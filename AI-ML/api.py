from __future__ import annotations

from typing import List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from models import CitizenProfile, Scheme, SearchResponse
from search_engine import JanSathiSearchEngine


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Citizen query in English, Odia, Hindi, or Hinglish")
    profile: Optional[CitizenProfile] = None
    top_k: int = Field(default=5, ge=1, le=10)
    include_excluded: bool = True
    use_llm_parser: bool = False
    generate_ai_summary: bool = False


app = FastAPI(title="JanSathi Track 1 — Hybrid AI Scheme Search", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = JanSathiSearchEngine(
    schemes_path="schemes.json",
    schema_path="scheme.schema.json",
)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "schemes_loaded": len(engine.schemes),
        "neural_embeddings_active": engine.encoder.is_neural,
        "embedding_model": engine.encoder.model_name,
    }


@app.get("/schemes", response_model=List[Scheme])
def list_schemes() -> List[Scheme]:
    return engine.schemes


@app.post("/search", response_model=SearchResponse)
def search_schemes(req: SearchRequest) -> SearchResponse:
    return engine.search(
        query=req.query,
        explicit_profile=req.profile,
        top_k=req.top_k,
        include_excluded=req.include_excluded,
        use_llm_parser=req.use_llm_parser,
        generate_ai_summary=req.generate_ai_summary,
    )