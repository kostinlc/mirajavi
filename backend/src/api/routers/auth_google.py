from __future__ import annotations

import uuid
from typing import Any, Dict, Tuple
from urllib.parse import urlencode, urlparse

import httpx
from fastapi import APIRouter, HTTPException, Request, Depends
from fastapi.responses import RedirectResponse
from jose import jwt

from ...core.config import settings
from ...core.logging import request_log
from ...core.security import create_access_token, validate_email_domain
from ...db.session import get_session
from sqlalchemy.orm import Session
from ...domain.repositories.user_repo import (
    get_users_by_email,
    get_user_by_company_email,
    create_user,
)


router = APIRouter(prefix="/auth", tags=["auth"])


# In-memory integration accounts (MVP)
# Keyed by (provider, provider_user_id)
INTEGRATION_ACCOUNTS: Dict[Tuple[str, str], Dict[str, Any]] = {}

# Scopes: usar mínimos para login (rápido) y completos solo para integraciones
LOGIN_SCOPES = "openid email profile"
INTEGRATION_SCOPES = (
    "openid email profile "
    "https://www.googleapis.com/auth/calendar.events "
    "https://www.googleapis.com/auth/drive.metadata.readonly "
    "https://www.googleapis.com/auth/gmail.readonly"
)


def _normalize_host(host: str | None) -> str:
    if not host:
        return "unknown"
    return "localhost" if host == "127.0.0.1" else host


def _redirect_uri(request: Request) -> str:
    # Prefer configured redirect URI; fallback to current host
    if settings.GOOGLE_REDIRECT_URI:
        return settings.GOOGLE_REDIRECT_URI
    base = f"{request.url.scheme}://{request.url.netloc}"
    return f"{base}/auth/google/callback"


def _use_db() -> bool:
    url = (settings.SUPABASE_DB_URI or settings.DATABASE_URL or "").lower()
    return bool(url) and not url.startswith("sqlite")


@router.get("/google/start")
def google_start(request: Request, mode: str | None = None):
    # Detectar modo stub antes de validar credenciales
    try:
        stub_mode = (str(settings.APP_ENV).lower() == "development") and ((mode or "").lower() in {"stub", "dev"})
    except Exception:
        stub_mode = False

    if not settings.GOOGLE_CLIENT_ID and not stub_mode:
        raise HTTPException(status_code=500, detail="GOOGLE_CLIENT_ID not configured")

    # Asegurar consistencia de host entre start y callback
    cb = _redirect_uri(request)
    target_netloc = urlparse(cb).netloc
    current_netloc = request.url.netloc
    if target_netloc and current_netloc and current_netloc != target_netloc:
        # Redirige a este mismo endpoint usando el host del callback antes de setear cookies
        # Preservar modo en la redirección si viene especificado
        mode_q = f"?mode={mode}" if mode else ""
        swap_url = f"{request.url.scheme}://{target_netloc}/auth/google/start{mode_q}"
        request_log(
            "auth_google_start_host_swap",
            from_host=current_netloc,
            to_host=target_netloc,
        )
        return RedirectResponse(url=swap_url, status_code=307)

    state = uuid.uuid4().hex

    # Dev stub mode: atajo para probar redirección y callback sin llamar a Google
    if stub_mode:
        secure = settings.FRONTEND_URL.startswith("https://")
        stub_resp = RedirectResponse(url=f"{cb}?code=fake-code&state={state}", status_code=302)
        stub_resp.set_cookie(
            "oauth_state",
            state,
            max_age=600,
            httponly=True,
            samesite="lax",
            secure=secure,
            path="/",
        )
        request_log(
            "auth_google_start_stub",
            method="GET",
            path="/auth/google/start",
            client_host=_normalize_host(request.client.host if request.client else None),
            state=state,
            mode="stub",
        )
        return stub_resp

    # Selección de scopes según modo:
    # - modo normal: mínimos para login rápido
    # - modo full: incluye Calendar/Drive/Gmail y solicita refresh token (offline)
    full_mode = (mode or "").lower() in {"full", "integrations", "all"}
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": cb,
        "response_type": "code",
        "scope": INTEGRATION_SCOPES if full_mode else LOGIN_SCOPES,
        "state": state,
    }
    if full_mode:
        params.update({
            "access_type": "offline",
            "prompt": "consent",
            # opcional: respetar scopes ya concedidos y agregar los faltantes
            "include_granted_scopes": "true",
        })
    else:
        params.update({
            "prompt": "select_account",
        })
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params)

    resp = RedirectResponse(url=url, status_code=302)
    # Cookie de estado (host-only para evitar conflictos localhost/127.0.0.1)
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

    request_log(
        "auth_google_start",
        method="GET",
        path="/auth/google/start",
        client_host=_normalize_host(request.client.host if request.client else None),
        state=state,
        mode=(mode or "login"),
    )
    return resp


@router.get("/google/callback")
async def google_callback(request: Request, code: str | None = None, state: str | None = None, session: Session = Depends(get_session)):
    # Permitir flujo stub en desarrollo sin requerir credenciales reales
    try:
        stub_flow = (str(settings.APP_ENV).lower() == "development") and (code == "fake-code")
    except Exception:
        stub_flow = False

    if not stub_flow and (not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET):
        raise HTTPException(status_code=500, detail="Google OAuth not fully configured")

    cookie_state = request.cookies.get("oauth_state")
    if not state or not cookie_state or state != cookie_state:
        request_log(
            "auth_google_callback_state_invalid",
            method="GET",
            path="/auth/google/callback",
            state=state,
            cookie_state=cookie_state,
        )
        raise HTTPException(status_code=400, detail="invalid oauth state")

    if not code:
        raise HTTPException(status_code=400, detail="missing code")

    # Intercambiar el código por tokens (o stub en dev)
    token_endpoint = "https://oauth2.googleapis.com/token"
    data = {
        "code": code,
        "client_id": settings.GOOGLE_CLIENT_ID,
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "redirect_uri": _redirect_uri(request),
        "grant_type": "authorization_code",
    }

    if not stub_flow:
        async with httpx.AsyncClient(timeout=10) as client:
            token_resp = await client.post(token_endpoint, data=data)
            if token_resp.status_code != 200:
                request_log(
                    "auth_google_token_exchange_failed",
                    status_code=token_resp.status_code,
                    body=token_resp.text,
                )
                raise HTTPException(status_code=401, detail="google token exchange failed")
            token_data = token_resp.json()
    else:
        token_data = {"access_token": "fake-access-token", "id_token": None, "refresh_token": None, "expires_in": 3600}

    id_token = token_data.get("id_token")
    access_token = token_data.get("access_token")
    refresh_token = token_data.get("refresh_token")
    expires_in = token_data.get("expires_in")

    # Obtener información del usuario (o stub en dev)
    email = None
    full_name = ""
    sub = None
    hd = None

    if stub_flow:
        email = "stub@example.com"
        full_name = "Stub User"
        sub = "google-sub-1"
        hd = "example.com"
    else:
        if id_token:
            try:
                payload = jwt.get_unverified_claims(id_token)
                email = payload.get("email")
                full_name = payload.get("name") or payload.get("given_name") or ""
                sub = payload.get("sub")
                hd = payload.get("hd")
            except Exception:
                pass

        if not email and access_token:
            async with httpx.AsyncClient(timeout=10) as client:
                ui_resp = await client.get(
                    "https://openidconnect.googleapis.com/v1/userinfo",
                    headers={"Authorization": f"Bearer {access_token}"},
                )
                if ui_resp.status_code == 200:
                    ui = ui_resp.json()
                    email = ui.get("email")
                    full_name = ui.get("name") or ""
                    sub = ui.get("sub")
                    hd = ui.get("hd")

    if not email:
        request_log("auth_google_userinfo_missing")
        raise HTTPException(status_code=401, detail="google user info not available")

    # Validación opcional de dominio permitido
    if not validate_email_domain(email):
        raise HTTPException(status_code=400, detail="email domain not allowed")

    # Crear/actualizar usuario e integración (DB si disponible, sino in-memory)
    from .auth_local import USERS, COMPANIES, User, Company

    # Buscar usuario por email
    if _use_db():
        candidates = get_users_by_email(session, email)
    else:
        candidates = [u for (cid, e), u in USERS.items() if e == email]
    if len(candidates) == 1:
        user = candidates[0]
        role = user.role
    elif len(candidates) > 1:
        # Ambiguo: elegir el primero (MVP) y loggear
        user = candidates[0]
        role = user.role
        request_log("auth_google_ambiguous_email", email=email, matched_user_id=user.id)
    else:
        # Crear empresa basada en dominio (o hd)
        domain = (hd or email.split("@", 1)[1]).lower()
        company_id = str(uuid.uuid4())
        company = Company(id=company_id, name=domain)
        COMPANIES[company_id] = company

        role = "admin"
        if _use_db():
            user_id = str(uuid.uuid4())
            user = create_user(
                session,
                id=user_id,
                email=email,
                full_name=full_name or email.split("@", 1)[0],
                company_id=company_id,
                role=role,
                password_hash=b"",
            )
        else:
            user = User(
                id=str(uuid.uuid4()),
                email=email,
                full_name=full_name or email.split("@", 1)[0],
                company_id=company_id,
                role=role,
                password_hash=b"",
            )
            USERS[(company_id, email)] = user

    # Actualizar/crear cuenta de integración
    ia_key = ("google", (sub or email))
    acct = INTEGRATION_ACCOUNTS.get(ia_key)
    # Calcular expiración en epoch
    import time as _time
    expires_at = None
    try:
        if isinstance(expires_in, (int, float)):
            expires_at = int(_time.time()) + int(expires_in)
    except Exception:
        expires_at = None

    if acct:
        acct.update({
            "user_id": user.id,
            "company_id": user.company_id,
            "email": email,
            "name": full_name or acct.get("name", ""),
        })
        # Guardar tokens
        if access_token:
            acct["access_token"] = access_token
        if refresh_token:
            acct["refresh_token"] = refresh_token
        if expires_at:
            acct["expires_at"] = expires_at
        # Escopes concedidos (aproximados)
        acct["scopes"] = [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/calendar.events",
            "https://www.googleapis.com/auth/drive.metadata.readonly",
            "https://www.googleapis.com/auth/gmail.readonly",
        ]
    else:
        INTEGRATION_ACCOUNTS[ia_key] = {
            "id": str(uuid.uuid4()),
            "provider": "google",
            "provider_user_id": sub or email,
            "email": email,
            "name": full_name or "",
            "company_id": user.company_id,
            "user_id": user.id,
            # Tokens y metadata
            "access_token": access_token,
            "refresh_token": refresh_token,
            "expires_at": expires_at,
            "scopes": [
                "openid",
                "email",
                "profile",
                "https://www.googleapis.com/auth/calendar.events",
                "https://www.googleapis.com/auth/drive.metadata.readonly",
                "https://www.googleapis.com/auth/gmail.readonly",
            ],
        }

    # Emitir JWT y redirigir hacia el frontend
    token = create_access_token({"sub": user.id, "company_id": user.company_id, "role": role})
    redirect_url = f"{settings.FRONTEND_URL.rstrip('/')}/auth/callback?token={token}"
    # Debug: mostrar token en consola solo en desarrollo
    try:
        if str(settings.APP_ENV).lower() == "development":
            print(f"[DEBUG] OAuth token: {token}")
            # Logear sufijo del token para correlación sin exponerlo íntegro
            request_log("auth_google_token_tail", token_tail=token[-12:])
    except Exception:
        pass

    request_log(
        "auth_google_callback_success",
        method="GET",
        path="/auth/google/callback",
        company_id=user.company_id,
        user_id=user.id,
        email=email,
    )

    resp = RedirectResponse(url=redirect_url, status_code=302)
    # Limpiar cookie de estado
    resp.delete_cookie("oauth_state", path="/")
    return resp