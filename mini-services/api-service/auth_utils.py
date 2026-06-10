"""
Authentication utilities for the Marketplace API.
Mirrors the auth logic from /home/z/my-project/src/lib/auth.ts
"""

import bcrypt
import time
from fastapi import Request
from database import SessionLocal, Session as SessionModel, User


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(10)).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    """Verify a password against a bcrypt hash."""
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def get_auth_user_from_request(request: Request, db=None) -> dict | None:
    """
    Extract and validate the authenticated user from the request.
    Checks: 1) Authorization Bearer header, 2) x-auth-token header, 3) auth-token cookie
    Returns user dict or None.
    If db is provided, uses that session; otherwise creates and closes its own.
    """
    own_db = False
    if db is None:
        db = SessionLocal()
        own_db = True
    try:
        token = None

        # 1. Try Authorization header (Bearer token)
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header[7:]

        # 2. Try custom x-auth-token header
        if not token:
            token = request.headers.get("x-auth-token")

        # 3. Try cookie-based auth
        if not token:
            token = request.cookies.get("auth-token")

        if not token:
            return None

        # Look up session
        session = db.query(SessionModel).filter(
            SessionModel.sessionToken == token
        ).first()

        if not session:
            return None

        # Check expiry
        if session and session.expires and session.expires > int(time.time() * 1000):
            user = db.query(User).filter(User.id == session.userId).first()
            if user and user.isActive:
                return {
                    "id": user.id,
                    "email": user.email,
                    "name": user.name,
                    "role": user.role,
                    "image": user.image,
                    "isActive": user.isActive,
                }

        return None
    except Exception:
        return None
    finally:
        if own_db:
            db.close()


def require_auth(user: dict | None):
    """Return error response if user is not authenticated."""
    if not user:
        return {"error": "Unauthorized", "status": 401}
    return None


def require_role(user: dict | None, role: str):
    """Return error response if user doesn't have the required role."""
    if not user:
        return {"error": "Unauthorized", "status": 401}
    if user["role"] != role and user["role"] != "ADMIN":
        return {"error": "Forbidden", "status": 403}
    return None
