"""
auth.py
=======
A real (if intentionally minimal) authentication flow: username/password
checked against the `users` table (sha256-hashed), issuing an opaque bearer
token backed by an in-memory session map.

Scope note: this is a prototype-grade auth suitable for demoing the app,
NOT production-grade (no password reset/email flow, no refresh tokens, no
rate limiting, no HTTPS enforcement — the environment doesn't have any of
that to integrate with). Swap for a real identity provider (Auth0, Cognito,
your company SSO) before this goes anywhere near real claim data.
"""
import hashlib
import secrets
from fastapi import APIRouter, HTTPException, Header
from typing import Optional

from ..database import get_conn
from ..schemas import LoginRequest, LoginResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])

# token -> {username, display_name, role}
SESSIONS: dict = {}


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest):
    pw_hash = hashlib.sha256(payload.password.encode()).hexdigest()
    with get_conn() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE username = ? AND password_hash = ?",
            (payload.username, pw_hash),
        ).fetchone()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = secrets.token_hex(24)
    SESSIONS[token] = {"username": user["username"], "display_name": user["display_name"], "role": user["role"]}
    return LoginResponse(token=token, display_name=user["display_name"], role=user["role"], username=user["username"])


@router.post("/logout")
def logout(authorization: Optional[str] = Header(None)):
    token = _extract_token(authorization)
    SESSIONS.pop(token, None)
    return {"ok": True}


def _extract_token(authorization: Optional[str]) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header.")
    return authorization.split(" ", 1)[1]


def get_current_user(authorization: Optional[str] = Header(None)):
    token = _extract_token(authorization)
    session = SESSIONS.get(token)
    if not session:
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please log in again.")
    return session
