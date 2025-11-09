from __future__ import annotations

from typing import Dict, Optional
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, validator

from ..deps import get_current_user, CurrentUser
from ...core.logging import request_log


router = APIRouter(prefix="/settings", tags=["settings"])


# In-memory store por empresa (MVP)
SETTINGS_GENERAL: Dict[str, "GeneralSettings"] = {}
SETTINGS_CRM: Dict[str, Dict[str, str]] = {}


class GeneralSettings(BaseModel):
    company_name: str = Field(min_length=2, max_length=120)
    timezone: str
    locale: str
    date_format: str
    theme: str

    @validator("timezone")
    def validate_tz(cls, v: str) -> str:
        try:
            ZoneInfo(v)
        except Exception:
            raise ValueError("invalid IANA timezone")
        return v

    @validator("locale")
    def validate_locale(cls, v: str) -> str:
        if v not in {"es-CL", "en-US"}:
            raise ValueError("invalid locale")
        return v

    @validator("date_format")
    def validate_datefmt(cls, v: str) -> str:
        if v not in {"DD/MM/YYYY", "MM/DD/YYYY"}:
            raise ValueError("invalid date_format")
        return v

    @validator("theme")
    def validate_theme(cls, v: str) -> str:
        if v not in {"auto", "light", "dark"}:
            raise ValueError("invalid theme")
        return v


def error_response(status_code: int, code: str, message: str, details: Optional[dict] = None):
    return JSONResponse(status_code=status_code, content={
        "error": {
            "code": code,
            "message": message,
            "details": details or {},
        }
    })


def _defaults(company_name: str | None = None) -> GeneralSettings:
    return GeneralSettings(
        company_name=company_name or "MindLytics SpA",
        timezone="America/Santiago",
        locale="es-CL",
        date_format="DD/MM/YYYY",
        theme="auto",
    )


def _require_admin(current: CurrentUser) -> Optional[JSONResponse]:
    if (current.role or "").lower() != "admin":
        return error_response(403, "FORBIDDEN", "Admin role required")
    return None


@router.get("/general")
def get_general(current: CurrentUser = Depends(get_current_user)):
    # RBAC admin
    rb = _require_admin(current)
    if rb is not None:
        return rb

    # Obtener o generar defaults por empresa
    settings = SETTINGS_GENERAL.get(current.company_id)
    if not settings:
        settings = _defaults()
        SETTINGS_GENERAL[current.company_id] = settings

    request_log(
        "settings_general_get",
        method="GET",
        path="/settings/general",
        company_id=current.company_id,
        user_id=current.id,
        role=current.role,
    )

    return settings.dict()


class UpdateGeneralBody(BaseModel):
    company_name: str = Field(min_length=2, max_length=120)
    timezone: str
    locale: str
    date_format: str
    theme: str

    # Reutilizamos validaciones
    _tz = validator("timezone", allow_reuse=True)(GeneralSettings.__validators__["timezone"][0])
    _loc = validator("locale", allow_reuse=True)(GeneralSettings.__validators__["locale"][0])
    _df = validator("date_format", allow_reuse=True)(GeneralSettings.__validators__["date_format"][0])
    _th = validator("theme", allow_reuse=True)(GeneralSettings.__validators__["theme"][0])


@router.put("/general")
def put_general(body: UpdateGeneralBody, current: CurrentUser = Depends(get_current_user)):
    # RBAC admin
    rb = _require_admin(current)
    if rb is not None:
        return rb

    try:
        patched = GeneralSettings(**body.dict())
    except Exception as e:
        return error_response(400, "INVALID_INPUT", "Invalid settings payload", {"reason": str(e)})

    SETTINGS_GENERAL[current.company_id] = patched

    request_log(
        "settings_general_put",
        method="PUT",
        path="/settings/general",
        company_id=current.company_id,
        user_id=current.id,
        role=current.role,
    )

    return patched.dict()


# ---- CRM Settings ----
class CRMStatus(BaseModel):
    provider: str
    connected: bool
    last_checked_at: Optional[str] = None
    masked_token: Optional[str] = None


class UpdateCRMBody(BaseModel):
    provider: str = Field(regex=r"^hubspot$")
    private_app_token: str = Field(min_length=20, max_length=200)


def _mask_token(token: str) -> str:
    suffix = token[-4:] if len(token) >= 4 else token
    return f"pat-****-{suffix}"


@router.get("/crm")
def get_crm(current: CurrentUser = Depends(get_current_user)):
    rb = _require_admin(current)
    if rb is not None:
        return rb

    entry = SETTINGS_CRM.get(current.company_id)
    if not entry:
        return CRMStatus(provider="hubspot", connected=False)

    masked = _mask_token(entry.get("token", "")) if entry.get("token") else None
    return CRMStatus(
        provider="hubspot",
        connected=bool(entry.get("token")),
        last_checked_at=entry.get("last_checked_at"),
        masked_token=masked,
    ).dict()


@router.put("/crm")
def put_crm(body: UpdateCRMBody, current: CurrentUser = Depends(get_current_user)):
    rb = _require_admin(current)
    if rb is not None:
        return rb

    # Guardar token (write-only) y metadata
    from datetime import datetime, timezone
    SETTINGS_CRM[current.company_id] = {
        "provider": body.provider,
        "token": body.private_app_token,
        "last_checked_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
    }

    request_log(
        "settings_crm_put",
        method="PUT",
        path="/settings/crm",
        company_id=current.company_id,
        user_id=current.id,
        role=current.role,
    )

    return {"connected": True}