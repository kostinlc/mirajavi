from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import Dict, Optional

import bcrypt
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwt, JWTError
from pydantic import BaseModel, EmailStr, Field

from ...core.config import settings
from ...core.logging import request_log
from ...core.security import create_access_token, validate_email_domain
from ..deps import get_current_user, require_company


router = APIRouter(prefix="/auth", tags=["auth"])


# --- In-memory store (MVP) ---
@dataclass
class Company:
    id: str
    name: str


@dataclass
class User:
    id: str
    email: str
    full_name: str
    company_id: str
    role: str  # "admin" | "member"
    password_hash: bytes


COMPANIES: Dict[str, Company] = {}
# Unique by (company_id, email)
USERS: Dict[tuple[str, str], User] = {}


# --- Schemas ---
class SignUpBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=1)
    company_name: Optional[str] = None
    company_id: Optional[str] = None


class SignInBody(BaseModel):
    email: EmailStr
    password: str
    company_id: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class MeResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    company_id: str
    role: str


bearer_scheme = HTTPBearer(auto_error=False)


def _hash_password(plain: str) -> bytes:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(plain.encode("utf-8"), salt)


def _verify_password(plain: str, hashed: bytes) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed)
    except Exception:
        return False


def _get_user(company_id: str, email: str) -> Optional[User]:
    return USERS.get((company_id, email))


@router.post("/sign-up")
def sign_up(body: SignUpBody, request: Request):
    # Determine company
    if body.company_id:
        company = COMPANIES.get(body.company_id)
        if not company:
            raise HTTPException(status_code=400, detail="company_id not found")
        role = "member"
        company_id = company.id
    else:
        # Create new company if not provided
        if not body.company_name:
            raise HTTPException(status_code=400, detail="company_name is required when company_id is not provided")
        company_id = str(uuid.uuid4())
        company = Company(id=company_id, name=body.company_name)
        COMPANIES[company_id] = company
        role = "admin"

    # Validate allowed email domain (optional)
    if not validate_email_domain(str(body.email)):
        raise HTTPException(status_code=400, detail="email domain not allowed")

    # Validate unique email per company
    if _get_user(company_id, body.email):
        raise HTTPException(status_code=400, detail="email already exists for this company")

    user = User(
        id=str(uuid.uuid4()),
        email=body.email,
        full_name=body.full_name,
        company_id=company_id,
        role=role,
        password_hash=_hash_password(body.password),
    )
    USERS[(company_id, body.email)] = user

    request_log(
        "auth_sign_up",
        method="POST",
        path="/auth/sign-up",
        company_id=company_id,
        role=role,
        user_id=user.id,
        email=user.email,
    )

    # Issue token
    token = create_access_token({"sub": user.id, "company_id": company_id, "role": role})
    return TokenResponse(access_token=token)


@router.post("/sign-in")
def sign_in(body: SignInBody, request: Request):
    # Try to resolve company_id if not provided
    company_id = body.company_id
    if not company_id:
        # Find unique user across companies
        candidates = [u for (cid, email), u in USERS.items() if email == body.email]
        if len(candidates) == 0:
            raise HTTPException(status_code=401, detail="invalid credentials")
        if len(candidates) > 1:
            raise HTTPException(status_code=400, detail="company_id required when email exists in multiple companies")
        user = candidates[0]
    else:
        user = _get_user(company_id, body.email)
        if not user:
            raise HTTPException(status_code=401, detail="invalid credentials")

    if not _verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="invalid credentials")

    token = create_access_token({"sub": user.id, "company_id": user.company_id, "role": user.role})
    request_log("auth_sign_in", method="POST", path="/auth/sign-in", company_id=user.company_id, user_id=user.id, email=user.email)
    return TokenResponse(access_token=token)


@router.post("/sign-out")
def sign_out(request: Request):
    request_log("auth_sign_out", method="POST", path="/auth/sign-out")
    return {"ok": True}


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> User:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="unauthorized")
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])  # type: ignore[arg-type]
    except JWTError:
        raise HTTPException(status_code=401, detail="invalid token")
    sub = str(payload.get("sub"))
    company_id = str(payload.get("company_id"))
    # find user
    for u in USERS.values():
        if u.id == sub and u.company_id == company_id:
            return u
    raise HTTPException(status_code=401, detail="user not found")


@router.get("/me")
def me(current = Depends(get_current_user)) -> MeResponse:
    return MeResponse(
        id=current.id,
        email=next(u.email for u in USERS.values() if u.id == current.id and u.company_id == current.company_id),
        full_name=next(u.full_name for u in USERS.values() if u.id == current.id and u.company_id == current.company_id),
        company_id=current.company_id,
        role=current.role,
    )


@router.get("/company/{company_id}/me")
def me_in_company(company_id: str, current = Depends(require_company)) -> MeResponse:
    return MeResponse(
        id=current.id,
        email=next(u.email for u in USERS.values() if u.id == current.id and u.company_id == current.company_id),
        full_name=next(u.full_name for u in USERS.values() if u.id == current.id and u.company_id == current.company_id),
        company_id=current.company_id,
        role=current.role,
    )