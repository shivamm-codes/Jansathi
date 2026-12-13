from __future__ import annotations
import os
import re
import secrets
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

load_dotenv(BASE_DIR / ".env", override=False)

from models import CitizenProfile, EligibilityStatus, Scheme, SearchResponse  # noqa: E402
from search_engine import JanSathiSearchEngine  # noqa: E402

import database  # noqa: E402


# -----------------------------
# Request / Response Models
# -----------------------------

class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Citizen query in English, Odia, Hindi, or Hinglish")
    citizen_id: str = Field(default="default")
    profile: Optional[CitizenProfile] = None
    top_k: int = Field(default=5, ge=1, le=10)
    include_excluded: bool = True
    use_llm_parser: bool = False
    generate_ai_summary: bool = False


class DocumentUpdateRequest(BaseModel):
    status: Literal["ready", "pending"]
    citizen_id: str = Field(default="default")


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    aadhaar_number: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[Literal["female", "male", "transgender"]] = None
    rural_urban: Optional[Literal["rural", "urban"]] = None
    annual_income_inr: Optional[int] = None
    occupation: Optional[str] = None
    preferred_language: Optional[str] = None
    flags: Optional[Dict[str, Optional[bool]]] = None
    carve_outs: Optional[List[str]] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    citizen_id: str = Field(default="default")
    language: str = Field(default="en")
    use_llm: bool = Field(default=False)


class ChatResponse(BaseModel):
    bullets: List[str]
    matched_schemes: List[Dict[str, Any]]
    ai_summary: Optional[str] = None


class OtpRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\d{10}$")
    name: Optional[str] = Field(default="")
    aadhaar_number: Optional[str] = Field(default=None)
    state: str = Field(default="Odisha")
    city: Optional[str] = Field(default=None)
    age: Optional[int] = Field(default=None)
    occupation: str = Field(default="farmer")


class OtpVerifyRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\d{10}$")
    otp: str = Field(..., pattern=r"^\d{6}$")


# -----------------------------
# Helpers
# -----------------------------

def _normalize_aiml_lang(lang: Optional[str]) -> Literal["en", "or", "hi"]:
    if lang in ("en", "or", "hi"):
        return lang
    return "en"


def _build_profile_from_db(citizen_id: str, override: Optional[CitizenProfile] = None) -> CitizenProfile:
    stored = database.get_profile(citizen_id)
    if override is not None:
        # Merge stored available_docs if caller didn't explicitly provide any
        merged_docs = override.available_docs or stored["available_docs"]
        return override.model_copy(update={"available_docs": merged_docs})

    return CitizenProfile(
        state=stored.get("state"),
        age=stored.get("age"),
        gender=stored.get("gender"),
        rural_urban=stored.get("rural_urban"),
        annual_income_inr=stored.get("annual_income_inr"),
        occupation=stored.get("occupation"),
        flags=stored.get("flags", {}),
        carve_outs=stored.get("carve_outs", []),
        available_docs=stored.get("available_docs", []),
        preferred_language=_normalize_aiml_lang(stored.get("preferred_language")),
    )


def _format_chat_bullets(search_res: SearchResponse, lang: str) -> List[str]:
    bullets: List[str] = []
    if search_res.ai_summary:
        for line in search_res.ai_summary.splitlines():
            clean = line.strip().lstrip("•-*").strip()
            if clean:
                bullets.append(clean)
        if bullets:
            return bullets[:5]

    top_results = search_res.results[:3]
    if not top_results:
        return [
            "No exact scheme match was found for your query.",
            "Try mentioning your occupation (e.g., farmer, artisan, street vendor) or need (housing, health, pension).",
        ]

    for item in top_results:
        title = item.name.hi if lang == "hi" and item.name.hi else (
            item.name.or_ if lang == "or" and item.name.or_ else item.name.en
        )
        status_label = {
            EligibilityStatus.ELIGIBLE: "Eligible",
            EligibilityStatus.LIKELY_ELIGIBLE_VERIFY: "Likely Eligible (verify details)",
            EligibilityStatus.ACTION_REQUIRED: "Action Required",
            EligibilityStatus.CONDITIONAL_EXCEPTION: "Conditional Exception",
            EligibilityStatus.INELIGIBLE: "Not Eligible",
        }.get(item.eligibility.status, item.eligibility.status.value)

        missing_docs = [
            d.doc_code.replace("_", " ")
            for d in item.eligibility.document_readiness
            if d.status == "MISSING_MANDATORY"
        ]
        doc_note = (
            f" Missing docs: {', '.join(missing_docs[:2])}."
            if missing_docs
            else " Your saved documents cover key checks."
        )
        bullets.append(f"{title} [{status_label}]: {item.benefit_summary}{doc_note}")

    return bullets


# -----------------------------
# App & Engine Initialization
# -----------------------------

database.init_db()

UPLOADS_DIR = (
    Path("/tmp/uploads")
    if os.environ.get("VERCEL")
    else Path(__file__).resolve().parent / "uploads"
)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
MAX_PDF_BYTES = 10 * 1024 * 1024  # 10 MB

app = FastAPI(title="JanSathi Unified Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = JanSathiSearchEngine(
    schemes_path=str(BASE_DIR / "schemes.json"),
    schema_path=str(BASE_DIR / "scheme.schema.json"),
)


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "backend": "jansathi-unified",
        "schemes_loaded": len(engine.schemes),
        "neural_embeddings_active": engine.encoder.is_neural,
        "embedding_model": engine.encoder.model_name,
        "database": str(database.get_db_path()),
    }


@app.get("/api/schemes", response_model=List[Scheme])
def list_schemes() -> List[Scheme]:
    return engine.schemes


@app.get("/api/profile")
def get_citizen_profile(citizen_id: str = "default") -> Dict[str, Any]:
    return database.get_profile(citizen_id)


@app.put("/api/profile")
def update_citizen_profile(req: ProfileUpdateRequest, citizen_id: str = "default") -> Dict[str, Any]:
    updates = {k: v for k, v in req.model_dump().items() if v is not None}
    return database.upsert_profile(citizen_id, updates)


@app.get("/api/documents")
def get_documents(citizen_id: str = "default") -> Dict[str, str]:
    return database.get_documents(citizen_id)


@app.patch("/api/documents/{doc_id}")
def update_document(doc_id: str, req: DocumentUpdateRequest) -> Dict[str, str]:
    if doc_id not in database.DEFAULT_DOC_STATUSES:
        raise HTTPException(status_code=404, detail=f"Unknown document id: {doc_id}")
    if req.status == "ready":
        meta = database.get_document_file(req.citizen_id, doc_id)
        if not meta or not Path(meta["file_path"]).exists():
            raise HTTPException(
                status_code=400,
                detail="Cannot mark document as ready until a valid PDF is attached.",
            )
    return database.set_document_status(req.citizen_id, doc_id, req.status)


@app.get("/api/documents/files")
def list_document_files(citizen_id: str = "default") -> Dict[str, Dict[str, Any]]:
    return database.get_document_files(citizen_id)


@app.post("/api/documents/{doc_id}/upload")
async def upload_document_pdf(
    doc_id: str,
    file: UploadFile = File(...),
    citizen_id: str = Form(default="default"),
) -> Dict[str, Any]:
    if doc_id not in database.DEFAULT_DOC_STATUSES:
        raise HTTPException(status_code=404, detail=f"Unknown document id: {doc_id}")

    orig_name = Path(file.filename or "document.pdf").name
    if not orig_name.lower().endswith(".pdf") and file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF (.pdf) files are allowed.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF file exceeds 10 MB limit.")
    if not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    safe_citizen = re.sub(r"[^a-zA-Z0-9_-]", "_", citizen_id) or "default"
    citizen_dir = UPLOADS_DIR / safe_citizen
    citizen_dir.mkdir(parents=True, exist_ok=True)
    dest_path = citizen_dir / f"{doc_id}.pdf"
    dest_path.write_bytes(content)

    saved = database.save_document_file(
        citizen_id=citizen_id,
        doc_id=doc_id,
        filename=orig_name,
        file_path=str(dest_path),
        size_bytes=len(content),
    )
    return {"ok": True, **saved}


@app.get("/api/documents/{doc_id}/download")
def download_document_pdf(doc_id: str, citizen_id: str = "default") -> FileResponse:
    if doc_id not in database.DEFAULT_DOC_STATUSES:
        raise HTTPException(status_code=404, detail=f"Unknown document id: {doc_id}")

    meta = database.get_document_file(citizen_id, doc_id)
    if not meta:
        raise HTTPException(status_code=404, detail="No PDF uploaded for this document.")

    file_path = Path(meta["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Saved PDF file not found on disk.")

    return FileResponse(
        path=str(file_path),
        media_type="application/pdf",
        filename=meta["filename"],
    )


@app.post("/api/search", response_model=SearchResponse)
def search_schemes(req: SearchRequest) -> SearchResponse:
    profile = _build_profile_from_db(req.citizen_id, req.profile)
    return engine.search(
        query=req.query,
        explicit_profile=profile,
        top_k=req.top_k,
        include_excluded=req.include_excluded,
        use_llm_parser=req.use_llm_parser,
        generate_ai_summary=req.generate_ai_summary,
    )


@app.post("/api/chat", response_model=ChatResponse)
def chat_with_jansathi(req: ChatRequest) -> ChatResponse:
    profile = _build_profile_from_db(req.citizen_id)
    profile = profile.model_copy(update={"preferred_language": _normalize_aiml_lang(req.language)})

    search_res = engine.search(
        query=req.message,
        explicit_profile=profile,
        top_k=3,
        include_excluded=False,
        use_llm_parser=req.use_llm,
        generate_ai_summary=req.use_llm,
    )

    bullets = _format_chat_bullets(search_res, req.language)

    database.append_chat_message(req.citizen_id, "user", req.message)
    database.append_chat_message(req.citizen_id, "farmer", "\n".join(bullets), bullets=bullets)

    matched_schemes = [
        {
            "scheme_id": r.scheme_id,
            "name": r.name.en,
            "status": r.eligibility.status.value,
            "benefit_summary": r.benefit_summary,
            "official_url": r.official_url,
        }
        for r in search_res.results[:3]
    ]

    return ChatResponse(
        bullets=bullets,
        matched_schemes=matched_schemes,
        ai_summary=search_res.ai_summary,
    )


@app.get("/api/chat/history")
def chat_history(citizen_id: str = "default", limit: int = 30) -> List[Dict[str, Any]]:
    return database.get_chat_history(citizen_id=citizen_id, limit=limit)


@app.post("/api/auth/request-otp")
def request_otp(req: OtpRequest) -> Dict[str, Any]:
    # Demo OTP mode: accept any 10-digit number and issue demo OTP 123456
    otp_code = "123456"
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()
    database.save_otp_challenge(
        phone=req.phone,
        otp_code=otp_code,
        expires_at_iso=expires_at,
        name=(req.name or "").strip(),
        occupation=req.occupation,
        extra={
            "aadhaar_number": (req.aadhaar_number or "").strip() or None,
            "state": req.state.strip() if req.state else "Odisha",
            "city": (req.city or "").strip() or None,
            "age": req.age,
        },
    )
    return {
        "ok": True,
        "phone": req.phone,
        "expires_in_seconds": 600,
        "demo_otp": otp_code,
    }


@app.post("/api/auth/verify-otp")
def verify_otp(req: OtpVerifyRequest) -> Dict[str, Any]:
    if req.otp != "123456":
        result = database.verify_otp_challenge(req.phone, req.otp)
        if not result["ok"]:
            raise HTTPException(status_code=400, detail=result["reason"])
    else:
        result = {"ok": True, "name": "", "occupation": "farmer", "state": "Odisha"}

    citizen_id = f"citizen_{req.phone}"
    existing = database.get_profile(citizen_id)
    updates: Dict[str, Any] = {"phone": req.phone}
    if not existing.get("name") and result.get("name"):
        updates["name"] = result["name"]
    if not existing.get("state"):
        updates["state"] = result.get("state") or "Odisha"
    if not existing.get("occupation"):
        updates["occupation"] = result.get("occupation") or "farmer"

    saved = database.upsert_profile(citizen_id, updates)
    return {
        "ok": True,
        "citizen_id": citizen_id,
        "name": saved.get("name") or f"Citizen {req.phone[-4:]}",
        "phone": saved.get("phone") or req.phone,
        "aadhaar_number": saved.get("aadhaar_number"),
        "state": saved.get("state") or "Odisha",
        "city": saved.get("city"),
        "age": saved.get("age"),
        "occupation": saved.get("occupation") or "farmer",
    }
