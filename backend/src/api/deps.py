from __future__ import annotations

from dataclasses import dataclass

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from ..core.config import settings


bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class CurrentUser:
    id: str
    company_id: str
    role: str


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> CurrentUser:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="unauthorized")
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])  # type: ignore[arg-type]
    except JWTError:
        # Token inválido o expirado
        raise HTTPException(status_code=401, detail="invalid or expired token")
    sub = str(payload.get("sub"))
    company_id = str(payload.get("company_id"))
    role = str(payload.get("role"))
    if not sub or not company_id:
        raise HTTPException(status_code=401, detail="invalid token payload")
    return CurrentUser(id=sub, company_id=company_id, role=role)


def require_company(company_id: str, current: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if current.company_id != company_id:
        raise HTTPException(status_code=403, detail="forbidden: cross-company access")
    return current