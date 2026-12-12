from __future__ import annotations

import time
import inspect
import os
from typing import Any, Dict, Optional

from dotenv import load_dotenv
try:
    from prune import Gemini
except ImportError:
    Gemini = None  # type: ignore[assignment,misc]

load_dotenv(override=True)

_raw_base_url = (os.getenv("PRUNE_BASE_URL") or "").strip().strip('"').strip("'").rstrip("/")
if not _raw_base_url:
    PRUNE_BASE_URL = "https://api.withprune.com"
elif not _raw_base_url.startswith(("http://", "https://")):
    PRUNE_BASE_URL = f"https://{_raw_base_url}"
else:
    PRUNE_BASE_URL = _raw_base_url

DEFAULT_PRUNE_MODEL = (os.getenv("PRUNE_MODEL") or "gemini-3.5-flash-lite").strip()
PARSER_MODEL = (os.getenv("PRUNE_PARSER_MODEL") or DEFAULT_PRUNE_MODEL).strip()
SUMMARY_MODEL = (os.getenv("PRUNE_SUMMARY_MODEL") or DEFAULT_PRUNE_MODEL).strip()
FALLBACK_MODELS = [
    m.strip()
    for m in (os.getenv("PRUNE_FALLBACK_MODELS") or "gemini-3.6-flash,gemini-3.8-flash").split(",")
    if m.strip()
]

# Stores the latest signed Prune receipt cleanly for API/UI telemetry
LAST_PRUNE_METADATA: Optional[Dict[str, Any]] = None


_CLIENT: Optional[Gemini] = None

def get_prune_client() -> Optional[Gemini]:
    global _CLIENT
    if Gemini is None:
        return None
    if _CLIENT is not None:
        return _CLIENT
    prune_key = (os.getenv("PRUNE_API_KEY") or "").strip()
    if not prune_key:
        return None
    _CLIENT = Gemini(
        api_key=None,
        prune_api_key=prune_key,
        prune_base_url=PRUNE_BASE_URL,
    )
    return _CLIENT

def _extract_text(result: Any) -> Optional[str]:
    global LAST_PRUNE_METADATA

    if result is None:
        return None
    if isinstance(result, str):
        return result.strip() or None

    # Save signed receipt if present on dict response
    if isinstance(result, dict):
        if "prune_metadata" in result:
            LAST_PRUNE_METADATA = result["prune_metadata"]

        # 1. Native Gemini response shape: candidates[0].content.parts[*].text
        candidates = result.get("candidates")
        if isinstance(candidates, list) and candidates:
            parts = candidates[0].get("content", {}).get("parts", [])
            texts = [
                p["text"]
                for p in parts
                if isinstance(p, dict) and p.get("text") and not p.get("thought")
            ]
            if texts:
                return "".join(texts).strip() or None

        # 2. OpenAI-style response shape: choices[0].message.content
        choices = result.get("choices")
        if isinstance(choices, list) and choices:
            content = choices[0].get("message", {}).get("content")
            if content:
                return str(content).strip() or None

        # 3. Flat dict fallback
        text = result.get("text") or result.get("content")
        if text:
            return str(text).strip() or None
        return None

    # Object-style responses
    if hasattr(result, "candidates") and result.candidates:
        parts = getattr(getattr(result.candidates[0], "content", None), "parts", []) or []
        texts = [
            getattr(p, "text", "")
            for p in parts
            if getattr(p, "text", None) and not getattr(p, "thought", False)
        ]
        if texts:
            return "".join(texts).strip() or None

    if hasattr(result, "choices") and result.choices:
        msg = getattr(result.choices[0], "message", None)
        content = getattr(msg, "content", None)
        if content:
            return str(content).strip() or None

    if hasattr(result, "text") and result.text:
        return str(result.text).strip() or None

    return None


def _call_once(
    client: Gemini,
    prompt: str,
    model: str,
    workload: Optional[str],
    max_tokens: int,
) -> Any:
    params = inspect.signature(client.generate_content).parameters
    kwargs: Dict[str, Any] = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
    }
    if "max_tokens" in params:
        kwargs["max_tokens"] = max_tokens
    elif "max_output_tokens" in params:
        kwargs["max_output_tokens"] = max_tokens
    if workload and "prune_workload" in params:
        kwargs["prune_workload"] = workload

    return client.generate_content(**kwargs)


def generate_text_via_prune(
    prompt: str,
    model_name: Optional[str] = None,
    workload: Optional[str] = None,
    max_tokens: int = 2048,
) -> Optional[str]:
    """Call Gemini through Prune with retry + fallback on 503/429 high-demand spikes."""
    client = get_prune_client()
    if client is None:
        return None

    primary = model_name or DEFAULT_PRUNE_MODEL
    # Try primary twice (with brief backoff), then fall back to secondary models
    attempts: list[tuple[str, float]] = [(primary, 0.0), (primary, 1.2)]
    for fb in FALLBACK_MODELS:
        if fb != primary:
            attempts.append((fb, 0.5))

    last_exc: Optional[Exception] = None
    for idx, (model, delay) in enumerate(attempts):
        if delay > 0:
            time.sleep(delay)
        try:
            result = _call_once(client, prompt, model, workload, max_tokens)
            text = _extract_text(result)
            if text:
                return text
        except Exception as exc:
            last_exc = exc
            err_str = str(exc).lower()
            is_transient = any(
                code in err_str
                for code in ("503", "429", "502", "504", "high demand", "overloaded", "unavailable")
            )
            if is_transient and idx + 1 < len(attempts):
                continue
            raise

    if last_exc:
        raise last_exc
    return None