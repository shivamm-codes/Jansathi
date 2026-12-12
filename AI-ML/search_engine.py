from __future__ import annotations

import json
import math
import os
import re
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np

from eligibility_engine import EligibilityEngine
from models import (
    CitizenProfile,
    EligibilityStatus,
    Scheme,
    SchemeSearchResult,
    SearchResponse,
    StackableRecommendation,
)
from query_parser import merge_profiles, parse_query_offline, parse_query_with_gemini


# Common scheme aliases/acronyms citizens type in search bars
SCHEME_ALIASES: Dict[str, List[str]] = {
    "odisha_subhadra_yojana": ["subhadra", "subhadra card", "mahila 10000", "raksha bandhan 5000"],
    "odisha_cm_kisan": ["cm kisan", "cm-kisan", "kalia", "chasi", "kharif rabi 4000", "landless 12500"],
    "central_pm_kisan": ["pm kisan", "pm-kisan", "samman nidhi", "6000 farmer"],
    "odisha_krishi_vidya_nidhi": ["krishi vidya nidhi", "kalia scholarship", "cm kisan scholarship"],
    "odisha_pmjay_gjay": ["bsky", "gjay", "pmjay", "ayushman", "gopabandhu", "smart health card", "swasthya"],
    "odisha_antyodaya_gruha": ["agj", "antyodaya gruha", "biju pucca ghar", "bpgy", "pmay", "pucca house", "ama ghara"],
    "odisha_madhu_babu_pension": ["mbpy", "madhu babu", "madhubabu", "old age pension", "widow pension", "bhatta", "ssepd"],
    "central_pmmvy": ["pmmvy", "matru vandana", "mamata", "maternity", "pregnancy 5000", "second girl 6000"],
    "central_pm_vishwakarma": ["vishwakarma", "pm vishwakarma", "toolkit 15000", "artisan loan", "500 stipend"],
    "central_pm_svanidhi": ["svanidhi", "pm svanidhi", "street vendor", "thelewala", "lor", "rupay credit card"],
}

# Status ranking priority (eligible tiers first, ineligible separated)
STATUS_PRIORITY = {
    EligibilityStatus.ELIGIBLE: 0,
    EligibilityStatus.LIKELY_ELIGIBLE_VERIFY: 1,
    EligibilityStatus.ACTION_REQUIRED: 2,
    EligibilityStatus.CONDITIONAL_EXCEPTION: 3,
    EligibilityStatus.INELIGIBLE: 4,
}


def _tokenize(text: str) -> List[str]:
    """Unicode-aware tokenizer preserving English, Hindi, and Odia tokens."""
    return re.findall(r"[\w\u0900-\u097F\u0B00-\u0B7F]+", text.lower())


def _char_ngrams(text: str, n: int = 3) -> Counter:
    cleaned = f" {re.sub(r'\\s+', ' ', text.lower().strip())} "
    if len(cleaned) < n:
        return Counter([cleaned])
    return Counter(cleaned[i : i + n] for i in range(len(cleaned) - n + 1))


class _LocalDenseEncoder:
    """
    Multilingual local dense encoder (defaults to intfloat/multilingual-e5-small for
    English + Hindi + Odia). Automatically falls back to lightweight character n-gram
    vectors if sentence-transformers or cached weights are unavailable offline.
    """

    def __init__(self, model_name: str = "intfloat/multilingual-e5-small", allow_fallback: bool = True):
        self.model_name = model_name
        self.model = None
        self.use_e5_prefix = "e5" in model_name.lower()

        try:
         from sentence_transformers import SentenceTransformer

         try:
             self.model = SentenceTransformer(model_name, local_files_only=True)
         except Exception:
             self.model = SentenceTransformer(model_name)
        except Exception:
         if not allow_fallback:
             raise
         self.model = None

    @property
    def is_neural(self) -> bool:
        return self.model is not None

    def encode_passages(self, texts: List[str]) -> np.ndarray:
        if self.model is not None:
            prefixed = [f"passage: {t}" for t in texts] if self.use_e5_prefix else texts
            vecs = self.model.encode(prefixed, normalize_embeddings=True, show_progress_bar=False)
            return np.asarray(vecs, dtype=np.float32)
        return self._fallback_encode(texts)

    def encode_query(self, text: str) -> np.ndarray:
        if self.model is not None:
            prefixed = f"query: {text}" if self.use_e5_prefix else text
            vec = self.model.encode([prefixed], normalize_embeddings=True, show_progress_bar=False)[0]
            return np.asarray(vec, dtype=np.float32)
        return self._fallback_encode([text])[0]

    def _fallback_encode(self, texts: List[str], dim: int = 512) -> np.ndarray:
        """Deterministic hashed char 3-gram + word vector fallback (works 100% offline)."""
        mat = np.zeros((len(texts), dim), dtype=np.float32)
        for row, text in enumerate(texts):
            for gram, count in _char_ngrams(text, 3).items():
                mat[row, hash(gram) % dim] += float(count)
            for tok in _tokenize(text):
                mat[row, hash(f"tok:{tok}") % dim] += 2.5
            norm = np.linalg.norm(mat[row])
            if norm > 0:
                mat[row] /= norm
        return mat

def _compute_intent_boost(
    scheme_id: str,
    profile: CitizenProfile,
    elig: Any,
) -> float:
    boost = 0.0
    if elig.applied_exceptions:
        boost += 0.15

    # Specialized intent boosts so broad farmer/women schemes don't drown out exact matches
    if scheme_id == "odisha_krishi_vidya_nidhi" and (
        profile.occupation == "student" or profile.flags.get("is_cm_kisan_child")
    ):
        boost += 0.40
    elif scheme_id == "central_pmmvy" and (
        profile.flags.get("is_pregnant_or_lactating")
        or "second_child_girl" in profile.carve_outs
    ):
        boost += 0.40
    elif scheme_id == "odisha_antyodaya_gruha" and (
        profile.flags.get("owns_pucca_house") is False
        or "calamity_or_project_displaced" in profile.carve_outs
    ):
        boost += 0.25
    elif scheme_id == "odisha_madhu_babu_pension" and (
        profile.flags.get("is_widow") or bool(profile.mbpy_categories)
    ):
        boost += 0.25
    elif scheme_id == "central_pm_svanidhi" and profile.occupation == "street_vendor":
        boost += 0.25
    elif scheme_id == "central_pm_vishwakarma" and profile.occupation == "traditional_artisan":
        boost += 0.25

    return boost

class JanSathiSearchEngine:
    """
    Track 1 Hybrid AI Search Engine for JanSathi.
    Combines:
      1. Schema-validated loading of all 10 schemes
      2. Multi-vector local semantic search (per-grievance-tag + identity summary)
      3. BM25 lexical + multilingual alias scoring
      4. Deterministic tri-state EligibilityEngine + Carve-out guards
      5. Stackability, rejection traps, and optional Gemini grounded explanation
    """

    def __init__(
        self,
        schemes_path: str | Path = "schemes.json",
        schema_path: Optional[str | Path] = "scheme.schema.json",
        embedding_model: str = "intfloat/multilingual-e5-small",
        allow_embedding_fallback: bool = True,
    ):
        self.schemes_path = Path(schemes_path)
        self.schema_path = Path(schema_path) if schema_path else None
        self.schemes: List[Scheme] = self._load_and_validate_schemes()
        self.schemes_by_id: Dict[str, Scheme] = {s.scheme_id: s for s in self.schemes}
        self.eligibility_engine = EligibilityEngine()
        self.encoder = _LocalDenseEncoder(
            model_name=embedding_model,
            allow_fallback=allow_embedding_fallback,
        )

        # Precompute multi-vector semantic index + BM25 lexical index
        self._summary_vectors: np.ndarray
        self._tag_vectors: Dict[str, np.ndarray] = {}
        self._bm25_docs: List[Counter] = []
        self._bm25_idf: Dict[str, float] = {}
        self._avg_doc_len: float = 1.0
        self._build_indices()

    def _load_and_validate_schemes(self) -> List[Scheme]:
        raw_data = json.loads(self.schemes_path.read_text(encoding="utf-8"))

        if self.schema_path and self.schema_path.exists():
            try:
                import jsonschema

                schema = json.loads(self.schema_path.read_text(encoding="utf-8"))
                jsonschema.validate(instance=raw_data, schema=schema)
            except ImportError:
                pass  # Pydantic still validates structure below

        return [Scheme.model_validate(item) for item in raw_data]

    def _build_indices(self) -> None:
        summary_texts: List[str] = []
        corpus_tokens: List[List[str]] = []

        for scheme in self.schemes:
            aliases = SCHEME_ALIASES.get(scheme.scheme_id, [])
            identity_text = " | ".join(
                filter(
                    None,
                    [
                        scheme.name.en,
                        scheme.name.or_,
                        scheme.name.hi,
                        scheme.category.replace("_", " "),
                        scheme.level,
                        scheme.benefit_summary,
                        " ".join(aliases),
                    ],
                )
            )
            summary_texts.append(identity_text)

            # Embed each grievance tag independently to avoid dilution
            tag_inputs = list(scheme.grievance_tags) + aliases
            self._tag_vectors[scheme.scheme_id] = self.encoder.encode_passages(tag_inputs)

            # Lexical BM25 corpus (includes localized names, aliases, grievance tags, summary, exceptions)
            full_lex = " ".join(
                filter(
                    None,
                    [
                        scheme.scheme_id.replace("_", " "),
                        scheme.name.en,
                        scheme.name.or_,
                        scheme.name.hi,
                        scheme.category.replace("_", " "),
                        " ".join(aliases),
                        " ".join(scheme.grievance_tags),
                        scheme.benefit_summary,
                        " ".join(scheme.exclusions.eligibility_exceptions),
                    ],
                )
            )
            tokens = _tokenize(full_lex)
            corpus_tokens.append(tokens)
            self._bm25_docs.append(Counter(tokens))

        self._summary_vectors = self.encoder.encode_passages(summary_texts)

        # Compute BM25 IDF
        n_docs = len(corpus_tokens)
        self._avg_doc_len = sum(len(t) for t in corpus_tokens) / max(n_docs, 1)
        df: Counter = Counter()
        for doc_counter in self._bm25_docs:
            for term in doc_counter:
                df[term] += 1
        self._bm25_idf = {
            term: math.log(1.0 + (n_docs - freq + 0.5) / (freq + 0.5))
            for term, freq in df.items()
        }

    def _bm25_scores(self, query: str, k1: float = 1.5, b: float = 0.75) -> List[float]:
        q_tokens = _tokenize(query)
        ql = query.lower()
        scores: List[float] = []

        for idx, doc_counter in enumerate(self._bm25_docs):
            doc_len = sum(doc_counter.values())
            score = 0.0
            for term in q_tokens:
                tf = doc_counter.get(term, 0)
                if tf == 0:
                    continue
                idf = self._bm25_idf.get(term, 0.0)
                denom = tf + k1 * (1.0 - b + b * (doc_len / self._avg_doc_len))
                score += idf * (tf * (k1 + 1.0)) / denom

            # Exact scheme name / alias phrase boost
            scheme = self.schemes[idx]
            phrase_targets = [
                scheme.name.en.lower(),
                (scheme.name.or_ or "").lower(),
                (scheme.name.hi or "").lower(),
                *SCHEME_ALIASES.get(scheme.scheme_id, []),
            ]
            if any(p and p in ql for p in phrase_targets):
                score += 4.0

            scores.append(score)

        max_s = max(scores) if scores else 0.0
        return [s / max_s if max_s > 0 else 0.0 for s in scores]

    def _semantic_scores(self, query: str) -> List[float]:
        q_vec = self.encoder.encode_query(query)
        summary_sims = np.dot(self._summary_vectors, q_vec)

        scores: List[float] = []
        for idx, scheme in enumerate(self.schemes):
            tag_vecs = self._tag_vectors[scheme.scheme_id]
            tag_sims = np.dot(tag_vecs, q_vec)
            best_tag = float(np.max(tag_sims))
            top2_avg = float(np.mean(np.sort(tag_sims)[-2:])) if len(tag_sims) >= 2 else best_tag
            sum_sim = float(summary_sims[idx])
            # Weighted blend emphasizing crisp grievance-tag hits
            combined = 0.50 * best_tag + 0.25 * top2_avg + 0.25 * sum_sim
            scores.append(max(0.0, min(1.0, combined)))
        return scores

    def search(
        self,
        query: str,
        explicit_profile: Optional[CitizenProfile] = None,
        top_k: int = 5,
        min_relevance: float = 0.08,
        include_excluded: bool = True,
        use_llm_parser: bool = False,
        generate_ai_summary: bool = False,
    ) -> SearchResponse:
        # 1. Extract profile from natural language + merge explicit UI filters
        offline_profile = parse_query_offline(query)
        if use_llm_parser:
            llm_profile = parse_query_with_gemini(query)
            inferred = merge_profiles(offline_profile, llm_profile)
        else:
            inferred = offline_profile
        final_profile = merge_profiles(inferred, explicit_profile)

        # 2. Compute hybrid retrieval scores across all 10 schemes
        sem_scores = self._semantic_scores(query)
        lex_scores = self._bm25_scores(query)

        # Give slightly higher weight to dense embeddings when neural model is loaded
        w_sem, w_lex = (0.62, 0.38) if self.encoder.is_neural else (0.35, 0.65)

        eligible_bucket: List[SchemeSearchResult] = []
        excluded_bucket: List[SchemeSearchResult] = []

        for idx, scheme in enumerate(self.schemes):
            sem = sem_scores[idx]
            lex = lex_scores[idx]
            fused = round(w_sem * sem + w_lex * lex, 4)

            eval_res = self.eligibility_engine.evaluate(scheme, final_profile)

            # Resolve stackable companion schemes
            stackables = [
                StackableRecommendation(
                    scheme_id=sid,
                    name_en=self.schemes_by_id[sid].name.en,
                    benefit_summary=self.schemes_by_id[sid].benefit_summary,
                )
                for sid in scheme.stackable_with
                if sid in self.schemes_by_id
            ]
            boost = _compute_intent_boost(scheme.scheme_id, final_profile, eval_res)
            fused = round(min(1.0, fused + boost), 4)
            item = SchemeSearchResult(
                scheme_id=scheme.scheme_id,
                name=scheme.name,
                level=scheme.level,
                category=scheme.category,
                benefit_summary=scheme.benefit_summary,
                official_url=scheme.official_url,
                last_verified=scheme.last_verified,
                relevance_score=fused,
                semantic_score=round(sem, 4),
                lexical_score=round(lex, 4),
                eligibility=eval_res,
                stackable_recommendations=stackables,
                common_rejection_traps=scheme.common_rejection_traps,
                exclusion_checklist=scheme.exclusions.exclusion_checklist,
                eligibility_exceptions=scheme.exclusions.eligibility_exceptions,
            )

            if eval_res.status == EligibilityStatus.INELIGIBLE:
                excluded_bucket.append(item)
            else:
                eligible_bucket.append(item)

        # 3. Sort eligible results: relevance first, with light eligibility confidence tie-break
        eligible_bucket.sort(
            key=lambda r: (
                round(r.relevance_score, 2),
                -STATUS_PRIORITY[r.eligibility.status],
            ),
            reverse=True,
        )
        # Filter low-noise tail while always keeping at least top 1 if available
        filtered_results = [r for r in eligible_bucket if r.relevance_score >= min_relevance][:top_k]
        if not filtered_results and eligible_bucket:
            filtered_results = eligible_bucket[:top_k]

        excluded_bucket.sort(key=lambda r: r.relevance_score, reverse=True)
        excluded_out = [r for r in excluded_bucket if r.relevance_score >= min_relevance][:top_k] if include_excluded else []

        # 4. Optional grounded multilingual LLM explanation + Prune signed receipt
        ai_summary = None
        prune_receipt = None
        prune_raw_metadata = None
        if generate_ai_summary and filtered_results:
            import prune_client

            prune_client.LAST_PRUNE_METADATA = None  # avoid reusing a stale receipt on fallback
            top_score = filtered_results[0].relevance_score
            summary_candidates = [
                r for r in filtered_results[:3]
                if r.relevance_score >= max(0.25, top_score * 0.65)
            ] or filtered_results[:1]
            ai_summary = self._generate_grounded_summary(query, final_profile, summary_candidates)

            meta = prune_client.LAST_PRUNE_METADATA
            if meta:
                prune_raw_metadata = meta
                prune_receipt = {
                    "model": meta.get("receipt_model"),
                    "cache_hit": bool(meta.get("cache_hit")),
                    "shield_scanned": bool(
                        meta.get("shield_content_scanned") or meta.get("cache_pii_scrubbed")
                    ),
                    "pii_redacted": meta.get("pii_entities_redacted") or 0,
                    "cost_usd": meta.get("cost_with_prune_usd"),
                    "cost_saved_usd": meta.get("cost_saved_usd", 0.0),
                    "tokens_saved": meta.get("tokens_saved", 0),
                    "receipt_request_id": meta.get("receipt_request_id"),
                    "receipt_signature": meta.get("receipt_signature"),
                }

        return SearchResponse(
            query=query,
            inferred_profile=final_profile,
            results=filtered_results,
            excluded_schemes=excluded_out,
            ai_summary=ai_summary,
            prune_receipt=prune_receipt,
            prune_raw_metadata=prune_raw_metadata,
        )

    def _build_offline_summary(
        self,
        profile: CitizenProfile,
        candidates: List[SchemeSearchResult],
    ) -> str:
        lang = profile.preferred_language or "en"
        lines = ["Verified matching welfare schemes (instant offline summary):"]
        for i, r in enumerate(candidates, 1):
            names = r.name.model_dump(by_alias=True)
            title = names.get(lang) or names.get("en") or r.scheme_id
            lines.append(f"\n{i}. **{title}** ({r.eligibility.status.value})")
            lines.append(f"   - Benefit: {r.benefit_summary}")
            if r.eligibility.applied_exceptions:
                lines.append(f"   - Carve-out: {'; '.join(r.eligibility.applied_exceptions)}")
            if r.eligibility.verification_checklist:
                lines.append(f"   - Verify: {'; '.join(r.eligibility.verification_checklist[:3])}")
            if r.common_rejection_traps:
                lines.append(f"   - Watch out: {r.common_rejection_traps[0]}")
            lines.append(f"   - Official URL: {r.official_url}")
        return "\n".join(lines)

    
    def _generate_grounded_summary(
        self,
        query: str,
        profile: CitizenProfile,
        top_results: List[SchemeSearchResult],
        model_name: Optional[str] = None,
    ) -> Optional[str]:
        from prune_client import SUMMARY_MODEL, generate_text_via_prune

        lang_map = {"en": "English", "or": "Odia", "hi": "Hindi"}
        target_lang = lang_map.get(profile.preferred_language, "English")

        grounded_payload = [
            {
                "name": r.name.en,
                "status": r.eligibility.status.value,
                "benefit_summary": r.benefit_summary,
                "applied_exceptions": r.eligibility.applied_exceptions,
                "verification_checklist": r.eligibility.verification_checklist,
                "action_items": r.eligibility.action_items,
                "common_rejection_traps": r.common_rejection_traps[:2],
                "official_url": r.official_url,
            }
            for r in top_results
        ]

        prompt = (
            f"You are JanSathi, a citizen welfare assistant. Answer in clear, simple {target_lang}. "
            f"Use ONLY the verified JSON data below—never invent amounts, deadlines, or rules. "
            f"Never mention raw JSON field names or brackets (like applied_exceptions or []). "
            f"Only include a Carve-Out Exceptions section if applied_exceptions is non-empty. "
            f"Highlight top matching schemes, key verification steps, and top rejection traps.\n\n"
            f"Citizen Query: {query}\n"
            f"Verified Results JSON:\n{json.dumps(grounded_payload, ensure_ascii=False, indent=2)}"
        )

        try:
            text = generate_text_via_prune(
                prompt,
                model_name=model_name or SUMMARY_MODEL,
                workload="rag",
            )
            return text or self._build_offline_summary(profile, top_results)
        except Exception as e:
            print("Prune summary error:", e)
            return self._build_offline_summary(profile, top_results)