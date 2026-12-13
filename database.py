from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

DEFAULT_DB_PATH = (
    Path("/tmp/jansathi.db")
    if os.environ.get("VERCEL")
    else Path(__file__).resolve().parent / "jansathi.db"
)

DEFAULT_DOC_STATUSES: Dict[str, str] = {
    "aadhaar": "pending",
    "satbara": "pending",
    "income": "pending",
    "ration": "pending",
}

# Maps Frontend DocumentVault IDs to AI-ML scheme.schema.json doc_code values
FRONTEND_DOC_TO_CODES: Dict[str, List[str]] = {
    "aadhaar": ["aadhaar"],
    "satbara": ["land_ror_patta", "land_record"],
    "income": ["income_certificate"],
    "ration": ["ration_card_nfsa_sfss", "ration_card"],
}


def get_db_path() -> Path:
    env_path = os.getenv("JANSATHI_DB_PATH")
    return Path(env_path) if env_path else DEFAULT_DB_PATH


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(get_db_path())
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    """Create SQLite tables if they do not exist."""
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS citizen_profiles (
                citizen_id TEXT PRIMARY KEY,
                state TEXT,
                age INTEGER,
                gender TEXT,
                rural_urban TEXT,
                annual_income_inr INTEGER,
                occupation TEXT,
                preferred_language TEXT NOT NULL DEFAULT 'en',
                extra_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS document_vault (
                citizen_id TEXT NOT NULL,
                doc_id TEXT NOT NULL,
                status TEXT NOT NULL CHECK(status IN ('ready', 'pending')),
                updated_at TEXT NOT NULL,
                PRIMARY KEY (citizen_id, doc_id)
            );

            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                citizen_id TEXT NOT NULL,
                sender TEXT NOT NULL CHECK(sender IN ('user', 'farmer')),
                message TEXT NOT NULL,
                bullets_json TEXT NOT NULL DEFAULT '[]',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS otp_challenges (
                phone TEXT PRIMARY KEY,
                otp_code TEXT NOT NULL,
                name TEXT NOT NULL,
                occupation TEXT NOT NULL,
                extra_json TEXT NOT NULL DEFAULT '{}',
                expires_at TEXT NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS document_files (
                citizen_id TEXT NOT NULL,
                doc_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                file_path TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                uploaded_at TEXT NOT NULL,
                PRIMARY KEY (citizen_id, doc_id)
            );
            """
        )
        # Ensure extra_json exists on older otp_challenges tables
        cols = {
            r["name"]
            for r in conn.execute("PRAGMA table_info(otp_challenges)").fetchall()
        }
        if "extra_json" not in cols:
            conn.execute(
                "ALTER TABLE otp_challenges ADD COLUMN extra_json TEXT NOT NULL DEFAULT '{}'"
            )


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def ensure_citizen(citizen_id: str = "default") -> None:
    """Ensure a citizen profile and default document vault rows exist."""
    now = _now_iso()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT citizen_id FROM citizen_profiles WHERE citizen_id = ?",
            (citizen_id,),
        ).fetchone()
        if not row:
            conn.execute(
                """
                INSERT INTO citizen_profiles (
                    citizen_id, state, preferred_language, extra_json, updated_at
                ) VALUES (?, ?, ?, ?, ?)
                """,
                (citizen_id, "Odisha", "en", "{}", now),
            )

        existing_docs = {
            r["doc_id"]
            for r in conn.execute(
                "SELECT doc_id FROM document_vault WHERE citizen_id = ?",
                (citizen_id,),
            ).fetchall()
        }
        for doc_id, default_status in DEFAULT_DOC_STATUSES.items():
            if doc_id not in existing_docs:
                conn.execute(
                    """
                    INSERT INTO document_vault (citizen_id, doc_id, status, updated_at)
                    VALUES (?, ?, ?, ?)
                    """,
                    (citizen_id, doc_id, default_status, now),
                )


def get_documents(citizen_id: str = "default") -> Dict[str, str]:
    ensure_citizen(citizen_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT doc_id, status FROM document_vault WHERE citizen_id = ?",
            (citizen_id,),
        ).fetchall()
    return {row["doc_id"]: row["status"] for row in rows}


def set_document_status(citizen_id: str, doc_id: str, status: str) -> Dict[str, str]:
    ensure_citizen(citizen_id)
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO document_vault (citizen_id, doc_id, status, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(citizen_id, doc_id) DO UPDATE SET
                status = excluded.status,
                updated_at = excluded.updated_at
            """,
            (citizen_id, doc_id, status, now),
        )
    return get_documents(citizen_id)


def get_profile(citizen_id: str = "default") -> Dict[str, Any]:
    ensure_citizen(citizen_id)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM citizen_profiles WHERE citizen_id = ?",
            (citizen_id,),
        ).fetchone()
    extra = json.loads(row["extra_json"] or "{}")
    docs = get_documents(citizen_id)
    available_docs: List[str] = []
    for doc_id, status in docs.items():
        if status == "ready":
            available_docs.extend(FRONTEND_DOC_TO_CODES.get(doc_id, [doc_id]))

    return {
        "citizen_id": row["citizen_id"],
        "name": extra.get("name"),
        "phone": extra.get("phone"),
        "aadhaar_number": extra.get("aadhaar_number"),
        "state": row["state"],
        "city": extra.get("city"),
        "age": row["age"],
        "gender": row["gender"],
        "rural_urban": row["rural_urban"],
        "annual_income_inr": row["annual_income_inr"],
        "occupation": row["occupation"],
        "preferred_language": row["preferred_language"],
        "flags": extra.get("flags", {}),
        "carve_outs": extra.get("carve_outs", []),
        "available_docs": sorted(set(available_docs)),
        "documents": docs,
        "updated_at": row["updated_at"],
    }


def upsert_profile(citizen_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    current = get_profile(citizen_id)
    extra = {
        "name": updates.get("name", current.get("name")),
        "phone": updates.get("phone", current.get("phone")),
        "aadhaar_number": updates.get("aadhaar_number", current.get("aadhaar_number")),
        "city": updates.get("city", current.get("city")),
        "flags": updates.get("flags", current.get("flags", {})),
        "carve_outs": updates.get("carve_outs", current.get("carve_outs", [])),
    }
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            UPDATE citizen_profiles SET
                state = ?,
                age = ?,
                gender = ?,
                rural_urban = ?,
                annual_income_inr = ?,
                occupation = ?,
                preferred_language = ?,
                extra_json = ?,
                updated_at = ?
            WHERE citizen_id = ?
            """,
            (
                updates.get("state", current.get("state")),
                updates.get("age", current.get("age")),
                updates.get("gender", current.get("gender")),
                updates.get("rural_urban", current.get("rural_urban")),
                updates.get("annual_income_inr", current.get("annual_income_inr")),
                updates.get("occupation", current.get("occupation")),
                updates.get("preferred_language", current.get("preferred_language", "en")),
                json.dumps(extra),
                now,
                citizen_id,
            ),
        )
    return get_profile(citizen_id)


def append_chat_message(
    citizen_id: str, sender: str, message: str, bullets: Optional[List[str]] = None
) -> None:
    ensure_citizen(citizen_id)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO chat_history (citizen_id, sender, message, bullets_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (citizen_id, sender, message, json.dumps(bullets or []), _now_iso()),
        )


def get_chat_history(citizen_id: str = "default", limit: int = 30) -> List[Dict[str, Any]]:
    ensure_citizen(citizen_id)
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, sender, message, bullets_json, created_at
            FROM chat_history
            WHERE citizen_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (citizen_id, limit),
        ).fetchall()
    return [
        {
            "id": row["id"],
            "sender": row["sender"],
            "message": row["message"],
            "bullets": json.loads(row["bullets_json"] or "[]"),
            "created_at": row["created_at"],
        }
        for row in reversed(rows)
    ]


def save_otp_challenge(
    phone: str,
    otp_code: str,
    expires_at_iso: str,
    name: str = "",
    occupation: str = "farmer",
    extra: Optional[Dict[str, Any]] = None,
) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO otp_challenges (phone, otp_code, name, occupation, extra_json, expires_at, attempts)
            VALUES (?, ?, ?, ?, ?, ?, 0)
            ON CONFLICT(phone) DO UPDATE SET
                otp_code = excluded.otp_code,
                name = excluded.name,
                occupation = excluded.occupation,
                extra_json = excluded.extra_json,
                expires_at = excluded.expires_at,
                attempts = 0
            """,
            (phone, otp_code, name, occupation, json.dumps(extra or {}), expires_at_iso),
        )


def verify_otp_challenge(phone: str, otp_code: str) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM otp_challenges WHERE phone = ?",
            (phone,),
        ).fetchone()
        if not row:
            return {"ok": False, "reason": "No OTP requested for this mobile number."}

        if row["attempts"] >= 5:
            return {"ok": False, "reason": "Too many incorrect attempts. Please request a new OTP."}

        expires_at = datetime.fromisoformat(row["expires_at"])
        if datetime.now(timezone.utc) > expires_at:
            return {"ok": False, "reason": "OTP expired. Please request a new OTP."}

        if row["otp_code"] != otp_code:
            conn.execute(
                "UPDATE otp_challenges SET attempts = attempts + 1 WHERE phone = ?",
                (phone,),
            )
            return {"ok": False, "reason": "Invalid OTP code. Please check and try again."}

        extra = json.loads(row["extra_json"] or "{}") if "extra_json" in row.keys() else {}
        conn.execute("DELETE FROM otp_challenges WHERE phone = ?", (phone,))
        return {
            "ok": True,
            "name": row["name"],
            "phone": row["phone"],
            "occupation": row["occupation"],
            "aadhaar_number": extra.get("aadhaar_number"),
            "state": extra.get("state") or "Odisha",
            "city": extra.get("city"),
            "age": extra.get("age"),
        }


def save_document_file(
    citizen_id: str,
    doc_id: str,
    filename: str,
    file_path: str,
    size_bytes: int,
) -> Dict[str, Any]:
    ensure_citizen(citizen_id)
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO document_files (citizen_id, doc_id, filename, file_path, size_bytes, uploaded_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(citizen_id, doc_id) DO UPDATE SET
                filename = excluded.filename,
                file_path = excluded.file_path,
                size_bytes = excluded.size_bytes,
                uploaded_at = excluded.uploaded_at
            """,
            (citizen_id, doc_id, filename, file_path, size_bytes, now),
        )
    set_document_status(citizen_id, doc_id, "ready")
    return {
        "doc_id": doc_id,
        "filename": filename,
        "size_bytes": size_bytes,
        "uploaded_at": now,
        "status": "ready",
    }


def get_document_files(citizen_id: str = "default") -> Dict[str, Dict[str, Any]]:
    ensure_citizen(citizen_id)
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT doc_id, filename, size_bytes, uploaded_at
            FROM document_files
            WHERE citizen_id = ?
            """,
            (citizen_id,),
        ).fetchall()
    return {
        row["doc_id"]: {
            "doc_id": row["doc_id"],
            "filename": row["filename"],
            "size_bytes": row["size_bytes"],
            "uploaded_at": row["uploaded_at"],
        }
        for row in rows
    }


def get_document_file(citizen_id: str, doc_id: str) -> Optional[Dict[str, Any]]:
    ensure_citizen(citizen_id)
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT doc_id, filename, file_path, size_bytes, uploaded_at
            FROM document_files
            WHERE citizen_id = ? AND doc_id = ?
            """,
            (citizen_id, doc_id),
        ).fetchone()
    if not row:
        return None
    return dict(row)
