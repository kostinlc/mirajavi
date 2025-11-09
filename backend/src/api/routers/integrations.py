from __future__ import annotations

from typing import Any, Dict, Tuple, Optional

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel
from urllib.parse import urlencode, urlparse

from ..deps import get_current_user, CurrentUser
from ...core.config import settings
from ...core.logging import request_log


router = APIRouter(prefix="/integrations", tags=["integrations"])


class GoogleStatus(BaseModel):
    provider: str
    status: str  # linked | not_linked
    scopes: list[str]
    has_refresh_token: bool
    # Compatibilidad con frontend existente
    connected: Optional[bool] = None


@router.get("/google/status", response_model=GoogleStatus, summary="Estado de integración Google")
def google_status(current: CurrentUser = Depends(get_current_user)) -> GoogleStatus:
    # Importamos el store in-memory desde auth_google
    try:
        from .auth_google import INTEGRATION_ACCOUNTS  # type: ignore
    except Exception:
        return GoogleStatus(provider="google", status="not_linked", scopes=[
            "openid","email","profile","calendar.readonly","drive.metadata.readonly","gmail.readonly"
        ], has_refresh_token=False)

    # Buscar alguna cuenta vinculada a la empresa actual
    for (_provider, _pid), acct in INTEGRATION_ACCOUNTS.items():
        if acct.get("company_id") == current.company_id and acct.get("provider") == "google":
            scopes = acct.get("scopes") or [
                "openid","email","profile",
                "https://www.googleapis.com/auth/calendar.events",
                "https://www.googleapis.com/auth/drive.metadata.readonly",
                "https://www.googleapis.com/auth/gmail.readonly",
            ]
            # Normalizar scopes a nombres cortos cuando aplicable
            short_scopes = []
            for s in scopes:
                if s.endswith("calendar.readonly"):
                    short_scopes.append("calendar.readonly")
                elif s.endswith("calendar.events"):
                    short_scopes.append("calendar.events")
                elif s.endswith("drive.metadata.readonly"):
                    short_scopes.append("drive.metadata.readonly")
                elif s.endswith("gmail.readonly"):
                    short_scopes.append("gmail.readonly")
                else:
                    short_scopes.append(s)

            return GoogleStatus(
                provider="google",
                status="linked",
                scopes=short_scopes,
                has_refresh_token=bool(acct.get("refresh_token")),
                connected=True,
            )

    return GoogleStatus(provider="google", status="not_linked", scopes=[
        "openid","email","profile","calendar.events","drive.metadata.readonly","gmail.readonly"
    ], has_refresh_token=False, connected=False)


def _redirect_uri(request: Request) -> str:
    # Prefer configured redirect URI; fallback to current host
    if settings.GOOGLE_REDIRECT_URI:
        return settings.GOOGLE_REDIRECT_URI
    base = f"{request.url.scheme}://{request.url.netloc}"
    return f"{base}/auth/google/callback"


def _build_oauth_url(request: Request, state: str) -> str:
    cb = _redirect_uri(request)
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": cb,
        "response_type": "code",
        "scope": "openid email profile https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/drive.metadata.readonly https://www.googleapis.com/auth/gmail.readonly",
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params)


@router.post("/google/connect", summary="Inicia vínculo Google (retorna redirect_url)")
def google_connect(request: Request, current: CurrentUser = Depends(get_current_user)):
    # Generar estado y URL de OAuth; setear cookie de estado
    import uuid
    if not settings.GOOGLE_CLIENT_ID:
        return JSONResponse(status_code=500, content={"error": {"code": "SERVER_ERROR", "message": "GOOGLE_CLIENT_ID not configured", "details": {}}})

    state = uuid.uuid4().hex
    url = _build_oauth_url(request, state)

    resp = JSONResponse(content={
        "status": "not_linked",
        "provider": "google",
        "scopes": [],
        "redirect_url": url,
        "ok": True,
    })

    secure = settings.FRONTEND_URL.startswith("https://")
    resp.set_cookie(
        "oauth_state",
        state,
        max_age=600,
        httponly=True,
        samesite="lax",
        secure=secure,
        path="/",
    )

    request_log("integrations_google_connect", method="POST", path="/integrations/google/connect", company_id=current.company_id, user_id=current.id)
    return resp


@router.get("/google/connect", summary="Inicia vínculo Google (redirección)")
def google_connect_redirect(request: Request, current: CurrentUser = Depends(get_current_user)):
    # Soporta flujo directo de navegador: redirigir al OAuth y setear cookie
    import uuid
    if not settings.GOOGLE_CLIENT_ID:
        from fastapi import HTTPException
        raise HTTPException(status_code=500, detail="GOOGLE_CLIENT_ID not configured")

    state = uuid.uuid4().hex
    url = _build_oauth_url(request, state)

    resp = RedirectResponse(url=url, status_code=302)
    secure = settings.FRONTEND_URL.startswith("https://")
    resp.set_cookie(
        "oauth_state",
        state,
        max_age=600,
        httponly=True,
        samesite="lax",
        secure=secure,
        path="/",
    )
    request_log("integrations_google_connect_redirect", method="GET", path="/integrations/google/connect", company_id=current.company_id, user_id=current.id)
    return resp


@router.post("/google/disconnect", summary="Revoca vínculo Google")
def google_disconnect(current: CurrentUser = Depends(get_current_user)):
    try:
        from .auth_google import INTEGRATION_ACCOUNTS  # type: ignore
    except Exception:
        return JSONResponse(status_code=500, content={"error": {"code": "SERVER_ERROR", "message": "integration store not available", "details": {}}})

    # Eliminar cuentas vinculadas a la empresa
    to_delete = []
    for key, acct in INTEGRATION_ACCOUNTS.items():
        if acct.get("company_id") == current.company_id and acct.get("provider") == "google":
            to_delete.append(key)
    for key in to_delete:
        del INTEGRATION_ACCOUNTS[key]

    request_log("integrations_google_disconnect", method="POST", path="/integrations/google/disconnect", company_id=current.company_id, user_id=current.id, deleted=len(to_delete))
    return {"status": "not_linked", "ok": True}