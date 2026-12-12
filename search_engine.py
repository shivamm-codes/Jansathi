from __future__ import annotations

import json
import math
import os
import re
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional
from prune_client import generate_text_via_prune, SUMMARY_MODEL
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


def _detect_query_intent(query: str) -> str:
    """Classify what kind of answer the citizen actually wants."""
    ql = query.lower()

    if any(k in ql for k in (
        "document", "documents", "docs", "paper", "papers", "certificate", "proof",
        "what do i need to submit", "required id",
        "दस्तावेज", "कागज", "प्रमाण पत्र", "କାଗଜପତ୍ର", "ଦସ୍ତାବିଜ", "ପ୍ରମାଣପତ୍ର",
    )):
        return "documents"

    if any(k in ql for k in (
        "compare", "difference between", " vs ", "versus", "stack", "combine",
        "together with", "both schemes", "अंतर", "तुलना", "ପାର୍ଥକ୍ୟ",
    )):
        return "comparison"

    if any(k in ql for k in (
        "reject", "rejection", "mistake", "trap", "why rejected", "ekyc", "e-kyc",
        "अस्वीकार", "गलती", "ପ୍ରତ୍ୟାଖ୍ୟାନ", "ଭୁଲ",
    )):
        return "rejection_traps"

    if any(k in ql for k in (
        "how much", "amount", "money", "rupees", "installment", "instalment",
        "benefit", "how many installments", "kitna paisa",
        "कितना पैसा", "कितने रुपये", "राशि", "କେତେ ଟଙ୍କା", "ସହାୟତା ରାଶି",
    )):
        return "benefit_amount"

    if any(k in ql for k in (
        "how to apply", "how do i apply", "where to apply", "apply online",
        "application process", "portal", "website", "registration", "register",
        "आवेदन कैसे", "अप्लाई कैसे", "ଆବେଦନ", "ପଞ୍ଜୀକରଣ",
    )):
        return "how_to_apply"

    if any(k in ql for k in (
        "am i eligible", "eligible", "can i get", "can i apply", "who can apply",
        "age limit", "income limit", "criteria", "qualification", "exception", "carve-out",
        "पात्र", "पात्रता", "योग्य", "ଯୋଗ୍ୟ", "ଯୋଗ୍ୟତା",
    )):
        return "eligibility"

    return "discovery"


def _detect_named_schemes(query: str, schemes_by_id: Dict[str, Any]) -> List[str]:
    """Detect if the user explicitly named one or more schemes (English/Hindi/Odia)."""
    ql = query.lower()
    alias_hints = {
        "subhadra": ("subhadra", "सुभद्रा", "ସୁଭଦ୍ରା"),
        "cm_kisan": ("cm-kisan", "cm kisan", "सीएम-किसान", "सीएम किसान", "ସିଏମ-କିଷାନ", "ସିଏମ କିଷାନ"),
        "pm_kisan": ("pm-kisan", "pm kisan", "पीएम-किसान", "पीएम किसान", "ପିଏମ-କିଷାନ"),
        "krishi_vidya": ("krishi vidya", "vidya nidhi", "kvn", "कृषि विद्या", "କୃଷି ବିଦ୍ୟା"),
        "antyodaya": ("antyodaya", "gruha jojana", "gruha yojana", "agj", "अंत्योदय", "ଅନ୍ତ୍ୟୋଦୟ"),
        "madhu_babu": ("madhu babu", "madhubabu", "mbpy", "मधु बाबू", "ମଧୁବାବୁ", "ମଧୁ ବାବୁ"),
        "pmmvy": ("pmmvy", "matru vandana", "मातृ वंदना", "ମାତୃ ବନ୍ଦନା"),
        "svanidhi": ("svanidhi", "swanidhi", "स्वनिधि", "ସ୍ୱନିଧି"),
        "vishwakarma": ("vishwakarma", "विश्वकर्मा", "ବିଶ୍ୱକର୍ମା"),
        "ayushman": ("ayushman", "pmjay", "pm-jay", "gjay", "gopabandhu", "आयुष्मान", "ଆୟୁଷ୍ମାନ", "ଗୋପବନ୍ଧୁ"),
    }

    matched: List[str] = []
    for sid, scheme in schemes_by_id.items():
        sid_l = sid.lower()
        names = scheme.name.model_dump(by_alias=True)
        if any(str(v).lower() in ql for v in names.values() if v):
            matched.append(sid)
            continue
        for key_part, aliases in alias_hints.items():
            if key_part in sid_l and any(a in ql for a in aliases):
                matched.append(sid)
                break
    return matched


_DOMAIN_HINTS = (
    # English
    "scheme", "yojana", "jojana", "welfare", "government", "govt", "subsidy",
    "pension", "scholarship", "loan", "credit", "grant", "benefit", "aid",
    "stipend", "allowance", "insurance", "hospital", "treatment", "health",
    "house", "housing", "pucca", "kutcha", "ration", "farmer", "farming",
    "agriculture", "crop", "land", "student", "college", "fee", "tuition",
    "woman", "women", "pregnant", "maternity", "widow", "senior", "elderly",
    "disabled", "divyang", "vendor", "hawker", "artisan", "carpenter", "tailor",
    "odisha", "bpl", "aadhaar", "aadhar", "ekyc", "dbt", "income", "poverty",
    # Hindi
    "योजना", "सरकारी", "पेंशन", "छात्रवृत्ति", "स्कॉलरशिप", "लोन", "ऋण",
    "सहायता", "लाभ", "बीमा", "अस्पताल", "इलाज", "घर", "आवास", "राशन",
    "किसान", "खेती", "छात्र", "फीस", "महिला", "गर्भवती", "विधवा", "बुजुर्ग",
    "दिव्यांग", "ठेला", "कारीगर", "ओडिशा", "आधार", "आय",
    # Odia
    "ଯୋଜନା", "ସରକାରୀ", "ଭତ୍ତା", "ବୃତ୍ତି", "ଋଣ", "ସହାୟତା", "ଲାଭ", "ବୀମା",
    "ଡାକ୍ତରଖାନା", "ଚିକିତ୍ସା", "ଘର", "ଆବାସ", "ରାସନ", "ଚାଷୀ", "କୃଷି", "ଛାତ୍ର",
    "ଫିସ୍", "ମହିଳା", "ଗର୍ଭବତୀ", "ବିଧବା", "ବୃଦ୍ଧ", "ଦିବ୍ୟାଙ୍ଗ", "ଓଡ଼ିଶା", "ଆଧାର",
)


def _is_out_of_domain(
    query: str,
    profile: CitizenProfile,
    query_intent: str,
    named_schemes: List[str],
    top_results: List[SchemeSearchResult],
) -> bool:
    """Return True if the query has no meaningful welfare-scheme signal."""
    if named_schemes or query_intent != "discovery":
        return False

    has_profile_signal = any([
        bool(profile.occupation),
        bool(profile.gender),
        profile.age is not None,
        profile.annual_income_inr is not None,
        bool(profile.rural_urban),
        any(profile.flags.values()) if isinstance(profile.flags, dict) else bool(profile.flags),
        any(profile.carve_outs.values()) if isinstance(profile.carve_outs, dict) else bool(profile.carve_outs),
        bool(profile.mbpy_categories),
        bool(profile.available_docs),
    ])
    if has_profile_signal:
        return False

    ql = query.lower()
    if any(hint in ql for hint in _DOMAIN_HINTS):
        return False

    if top_results and top_results[0].lexical_score >= 0.35:
        return False

    return True

def _out_of_domain_message(lang: Optional[str]) -> str:
    if lang == "hi":
        return (
            "मैं जनसाथी हूँ — मैं केवल ओडिशा और केंद्र सरकार की कल्याणकारी योजनाओं, "
            "पात्रता, आवश्यक दस्तावेजों और आवेदन प्रक्रिया से जुड़े सवालों में मदद कर सकता हूँ।\n\n"
            "कृपया किसी योजना या अपनी स्थिति से जुड़ा सवाल पूछें (जैसे: किसान सहायता, "
            "छात्रवृत्ति, महिला सहायता, आवास, स्वास्थ्य बीमा, या पेंशन)।"
        )
    if lang == "or":
        return (
            "ମୁଁ ଜନସାଥୀ — ମୁଁ କେବଳ ଓଡ଼ିଶା ଏବଂ କେନ୍ଦ୍ର ସରକାରଙ୍କ କଲ୍ୟାଣକାରୀ ଯୋଜନା, "
            "ଯୋଗ୍ୟତା, ଆବଶ୍ୟକୀୟ କାଗଜପତ୍ର ଏବଂ ଆବେଦନ ପ୍ରକ୍ରିୟା ବିଷୟରେ ସାହାଯ୍ୟ କରିପାରିବି।\n\n"
            "ଦୟାକରି କୌଣସି ସରକାରୀ ଯୋଜନା କିମ୍ବା ଆପଣଙ୍କ ଆବଶ୍ୟକତା ବିଷୟରେ ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ "
            "(ଯେପରିକି: ଚାଷୀ ସହାୟତା, ବୃତ୍ତି, ମହିଳା ସହାୟତା, ପକ୍କା ଘର, ସ୍ୱାସ୍ଥ୍ୟ ବୀମା, କିମ୍ବା ଭତ୍ତା)।"
        )
    return (
        "I'm JanSathi — I can only help with Odisha and Central Government welfare schemes, "
        "eligibility checks, required documents, and application steps.\n\n"
        "Please ask a relevant question (for example: farmer aid, college scholarships, "
        "women's financial support, housing, health insurance, street vendor loans, or pensions)."
    )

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

        query_intent = _detect_query_intent(query)
        named_schemes = _detect_named_schemes(query, self.schemes_by_id)
        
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
            if scheme.scheme_id in named_schemes and query_intent != "discovery":
              boost += 0.60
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
        if _is_out_of_domain(query, final_profile, query_intent, named_schemes, filtered_results):
            filtered_results = []
            excluded_bucket = []  # use your file's exact excluded list name
            ai_summary = _out_of_domain_message(final_profile.preferred_language)
            generate_ai_summary = False
        if generate_ai_summary and filtered_results:
            import prune_client
        
            prune_client.LAST_PRUNE_METADATA = None  # avoid reusing a stale receipt on fallback
            top_score = filtered_results[0].relevance_score
            summary_candidates = [
                r for r in filtered_results[:3]
                if r.relevance_score >= max(0.25, top_score * 0.65)
            ] or filtered_results[:1]
            if named_schemes and query_intent != "discovery":
                all_evaluated = filtered_results + excluded_out
                focused = [r for r in all_evaluated if r.scheme_id in named_schemes]
                if focused:
                    summary_candidates = focused
                    # For pure fact lookups, also keep UI cards focused on the asked scheme(s)
                    if query_intent in {"documents", "benefit_amount", "how_to_apply", "rejection_traps"}:
                        filtered_results = [r for r in filtered_results if r.scheme_id in named_schemes] or filtered_results[:1]

            ai_summary = self._generate_grounded_summary(
                query=query,
                profile=final_profile,
                top_results=summary_candidates,
                query_intent=query_intent,
            )
            if ai_summary and "[OFF_TOPIC]" in ai_summary:
                ai_summary = ai_summary.replace("[OFF_TOPIC]", "").strip()
                filtered_results = []
                excluded_bucket = []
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
        query_intent: str = "discovery",
        model_name: Optional[str] = None,
    ) -> str:
        lang_map = {"en": "English", "hi": "Hindi", "or": "Odia"}
        target_lang = lang_map.get(profile.preferred_language or "en", "English")

        # Send full verified scheme records so ANY specific question can be answered accurately
        grounded_payload = []
        for r in top_results:
            raw_scheme = self.schemes_by_id.get(r.scheme_id)
            raw_dump = raw_scheme.model_dump(mode="json", by_alias=True) if raw_scheme else {}
            grounded_payload.append({
                "scheme_id": r.scheme_id,
                "name": r.name.model_dump(mode="json", by_alias=True),
                "eligibility_evaluation": r.eligibility.model_dump(mode="json"),
                "benefit_summary": r.benefit_summary,
                "official_url": r.official_url,
                "common_rejection_traps": r.common_rejection_traps,
                "stackable_recommendations": [s.model_dump(mode="json") for s in r.stackable_recommendations],
                "verified_scheme_details": raw_dump,
            })

        intent_instructions = {
            "documents": (
                "The user is asking specifically about REQUIRED DOCUMENTS. "
                "Give a short, direct bullet list of the exact required documents (and any missing documents) "
                "for the requested scheme. Mention at most 1–2 document/e-KYC rejection traps if relevant, "
                "and include the official URL. Do NOT dump benefit summaries, unrelated schemes, or long essays."
            ),
            "benefit_amount": (
                "The user is asking specifically about BENEFIT AMOUNT / INSTALMENTS. "
                "Answer in 2–4 concise lines stating the exact rupee amount, instalment breakdown, "
                "payment mode (e.g., DBT), and official URL. Do NOT write unrelated sections."
            ),
            "how_to_apply": (
                "The user is asking HOW TO APPLY. "
                "Give concise, step-by-step application guidance grounded strictly in the JSON "
                "(including whether self-application is NOT allowed, such as survey/BDO identification), "
                "plus the official URL."
            ),
            "eligibility": (
                "The user is asking about ELIGIBILITY or a specific rule/exception. "
                "Directly state whether they appear eligible, conditionally eligible via a carve-out, "
                "or ineligible (citing exact hard_fail_reasons or applied_exceptions), followed by "
                "only the key criteria still needing verification."
            ),
            "rejection_traps": (
                "The user is asking about REJECTION REASONS or mistakes to avoid. "
                "List the verified common rejection traps clearly as bullet points."
            ),
            "comparison": (
                "The user is asking to COMPARE or STACK schemes. "
                "Briefly compare eligibility, benefits, and whether the schemes can be combined based strictly on the JSON."
            ),
            "discovery": (
                "The user wants to discover matching welfare schemes for their situation. "
                "Present the top matching schemes clearly with benefit summary, key verification steps, "
                "top rejection traps, and official URLs. Only mention carve-out exceptions if applied_exceptions is non-empty."
            ),
        }

        task_rule = intent_instructions.get(query_intent, intent_instructions["discovery"])

        prompt = (
            f"You are JanSathi, a citizen welfare assistant. Respond in clear, natural {target_lang}.\n"
            f"STRICT RULES:\n"
            f"- If <user_query> is off-topic, fictional, a joke request, or not a genuine question about government welfare schemes, "
            f"start your response with the exact tag [OFF_TOPIC] followed by 1–2 polite sentences stating that JanSathi only assists "
            f"with verified Odisha and Central welfare schemes and inviting a relevant question. Do NOT list schemes.\n"
            f"- Answer ONLY using <verified_data>. Never invent amounts, deadlines, documents, or rules.\n"
            f"- If a detail is not present in <verified_data>, say so plainly in one sentence.\n"
            f"- Never print raw JSON keys, field names, or brackets (like applied_exceptions or []).\n"
            f"- Match the length and structure strictly to what the user asked—no greeting filler or unrelated schemes.\n\n"
            f"TASK INSTRUCTION:\n{task_rule}\n\n"
            f"<verified_data>\n{json.dumps(grounded_payload, ensure_ascii=False, indent=2, default=str)}\n</verified_data>\n\n"
            f"<user_query>\n{query}\n</user_query>\n\n"
            f"Answer the user's exact query now in {target_lang}:"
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
