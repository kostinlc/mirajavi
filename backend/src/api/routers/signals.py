from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import List, Optional
import time
import httpx

from fastapi import APIRouter, Depends, HTTPException, Query, Body

from ..deps import get_current_user, CurrentUser
from ..schemas.pagination import Paginated, clamp_pagination, paginate_list
from ...core.logging import request_log


router = APIRouter(prefix="/signals", tags=["signals"])


def _require_google_integration(company_id: str) -> None:
    """Verifica si hay integración Google activa para la empresa (MVP: in-memory)."""
    try:
        # Importar almacenamiento in-memory desde auth_google
        from .auth_google import INTEGRATION_ACCOUNTS  # type: ignore
    except Exception:
        raise HTTPException(status_code=500, detail="integration store not available")

    for (_provider, _pid), acct in INTEGRATION_ACCOUNTS.items():
        if acct.get("company_id") == company_id:
            return
    raise HTTPException(status_code=400, detail="Google integration not active for company")


def _get_access_token(company_id: str) -> str:
    """Obtiene (y refresca si es necesario) el access token de Google para la empresa."""
    try:
        from .auth_google import INTEGRATION_ACCOUNTS  # type: ignore
        from ...core.config import settings  # type: ignore
    except Exception:
        raise HTTPException(status_code=500, detail="integration store not available")

    account: Optional[dict] = None
    for (_provider, _pid), acct in INTEGRATION_ACCOUNTS.items():
        if acct.get("company_id") == company_id and acct.get("provider") == "google":
            account = acct
            break

    if not account:
        raise HTTPException(status_code=400, detail="Google integration not active for company")

    token = account.get("access_token")
    expires_at = account.get("expires_at")
    refresh_token = account.get("refresh_token")

    # Si el token expira en <60s, intentar refrescar
    now = int(time.time())
    if not token or (isinstance(expires_at, int) and expires_at - now < 60):
        if not refresh_token:
            raise HTTPException(status_code=400, detail="Missing refresh token for Google account")
        data = {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "grant_type": "refresh_token",
            "refresh_token": refresh_token,
        }
        try:
            with httpx.Client(timeout=10) as client:
                resp = client.post("https://oauth2.googleapis.com/token", data=data)
                if resp.status_code != 200:
                    raise HTTPException(status_code=401, detail="google token refresh failed")
                td = resp.json()
                token = td.get("access_token")
                expires_in = td.get("expires_in")
                if token:
                    account["access_token"] = token
                if isinstance(expires_in, (int, float)):
                    account["expires_at"] = now + int(expires_in)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=500, detail="token refresh error")

    if not token:
        raise HTTPException(status_code=401, detail="google access token unavailable")
    return token


# ---- Modelos de items ----
from pydantic import BaseModel, Field


class CalendarEvent(BaseModel):
    id: str
    title: str
    start_at: datetime
    end_at: datetime


class CreateCalendarEventRequest(BaseModel):
    title: str = Field(min_length=1)
    start_at: datetime
    end_at: datetime
    color_id: Optional[str] = Field(default=None, description="Google Calendar colorId (1–11)")


class DriveFile(BaseModel):
    id: str
    name: str
    updated_at: datetime


class GmailThread(BaseModel):
    id: str
    subject: str
    last_message_at: datetime


def _fake_calendar_events(company_id: str) -> List[CalendarEvent]:
    now = datetime.utcnow().replace(microsecond=0)
    items: List[CalendarEvent] = []
    for i in range(1, 36):
        start = now + timedelta(minutes=30 * i)
        items.append(
            CalendarEvent(
                id=f"cal-{company_id}-{i}",
                title=f"Event {i}",
                start_at=start,
                end_at=start + timedelta(minutes=25),
            )
        )
    return items


def _google_calendar_today_items(token: str, page: int, page_size: int) -> tuple[List[CalendarEvent], bool]:
    """Obtiene eventos del día desde Google Calendar (primary). Devuelve items y si hay siguiente página."""
    # Rango del día en UTC
    start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    end = start + timedelta(days=1)
    time_min = start.isoformat() + "Z"
    time_max = end.isoformat() + "Z"

    next_token: Optional[str] = None
    # Iterar hasta alcanzar la página solicitada
    with httpx.Client(timeout=10) as client:
        for _ in range(1, page):
            params = {
                "timeMin": time_min,
                "timeMax": time_max,
                "singleEvents": "true",
                "orderBy": "startTime",
                "maxResults": page_size,
            }
            if next_token:
                params["pageToken"] = next_token
            r = client.get(
                "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
            )
            if r.status_code != 200:
                raise HTTPException(status_code=401, detail="calendar api failed")
            data = r.json()
            next_token = data.get("nextPageToken")
            if not next_token:
                break

        # Obtener la página solicitada
        params = {
            "timeMin": time_min,
            "timeMax": time_max,
            "singleEvents": "true",
            "orderBy": "startTime",
            "maxResults": page_size,
        }
        if next_token:
            params["pageToken"] = next_token
        r = client.get(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            headers={"Authorization": f"Bearer {token}"},
            params=params,
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="calendar api failed")
        data = r.json()
        items: List[CalendarEvent] = []
        for it in data.get("items", [])[:page_size]:
            start_at = it.get("start", {}).get("dateTime")
            end_at = it.get("end", {}).get("dateTime")
            title = it.get("summary") or ""
            if not start_at or not end_at:
                continue
            try:
                items.append(
                    CalendarEvent(
                        id=it.get("id", ""),
                        title=title,
                        start_at=datetime.fromisoformat(start_at.replace("Z", "+00:00")),
                        end_at=datetime.fromisoformat(end_at.replace("Z", "+00:00")),
                    )
                )
            except Exception:
                continue
        has_next = bool(data.get("nextPageToken"))
        return items, has_next


def _google_calendar_range_items(
    token: str,
    start_dt: datetime,
    end_dt: datetime,
    page: int,
    page_size: int,
) -> tuple[List[CalendarEvent], bool]:
    """Obtiene eventos dentro de un rango de fechas desde Google Calendar (primary).
    Devuelve items y si hay siguiente página.
    """
    # Normalizar a UTC y RFC3339
    if start_dt.tzinfo is None:
        start_dt = start_dt.replace(tzinfo=timezone.utc)
    else:
        start_dt = start_dt.astimezone(timezone.utc)
    if end_dt.tzinfo is None:
        end_dt = end_dt.replace(tzinfo=timezone.utc)
    else:
        end_dt = end_dt.astimezone(timezone.utc)

    time_min = start_dt.isoformat().replace("+00:00", "Z")
    time_max = end_dt.isoformat().replace("+00:00", "Z")

    next_token: Optional[str] = None
    max_results = min(page_size, 250)
    # Iterar hasta alcanzar la página solicitada
    with httpx.Client(timeout=10) as client:
        for _ in range(1, page):
            params = {
                "timeMin": time_min,
                "timeMax": time_max,
                "singleEvents": "true",
                "orderBy": "startTime",
                "maxResults": max_results,
            }
            if next_token:
                params["pageToken"] = next_token
            r = client.get(
                "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
            )
            if r.status_code != 200:
                raise HTTPException(status_code=401, detail="calendar api failed")
            data = r.json()
            next_token = data.get("nextPageToken")
            if not next_token:
                break

        # Obtener la página solicitada
        params = {
            "timeMin": time_min,
            "timeMax": time_max,
            "singleEvents": "true",
            "orderBy": "startTime",
            "maxResults": max_results,
        }
        if next_token:
            params["pageToken"] = next_token
        r = client.get(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            headers={"Authorization": f"Bearer {token}"},
            params=params,
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="calendar api failed")
        data = r.json()
        items: List[CalendarEvent] = []
        for it in data.get("items", [])[:page_size]:
            start_at = it.get("start", {}).get("dateTime")
            end_at = it.get("end", {}).get("dateTime")
            title = it.get("summary") or ""
            if not start_at or not end_at:
                continue
            try:
                items.append(
                    CalendarEvent(
                        id=it.get("id", ""),
                        title=title,
                        start_at=datetime.fromisoformat(start_at.replace("Z", "+00:00")),
                        end_at=datetime.fromisoformat(end_at.replace("Z", "+00:00")),
                    )
                )
            except Exception:
                continue
    has_next = bool(data.get("nextPageToken"))
    return items, has_next


def _google_calendar_insert_event(token: str, title: str, start_iso: str, end_iso: str, color_id: Optional[str] = None) -> CalendarEvent:
    """Crea un evento en el calendario primario de Google y devuelve el modelo unificado."""
    payload = {
        "summary": title,
        "start": {"dateTime": start_iso},
        "end": {"dateTime": end_iso},
    }
    if color_id:
        payload["colorId"] = color_id
    with httpx.Client(timeout=10) as client:
        r = client.post(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json=payload,
        )
        if r.status_code == 403:
            # Insufficient permissions (p.ej., sólo calendar.readonly)
            raise HTTPException(status_code=403, detail="insufficient permissions to create calendar events")
        if r.status_code == 401:
            raise HTTPException(status_code=401, detail="calendar api unauthorized")
        if r.status_code not in (200, 201):
            raise HTTPException(status_code=500, detail="calendar api create failed")
        data = r.json()
        start_at = data.get("start", {}).get("dateTime")
        end_at = data.get("end", {}).get("dateTime")
        ev_id = data.get("id", "")
        title_out = data.get("summary") or title
        if not start_at or not end_at:
            raise HTTPException(status_code=500, detail="calendar api returned invalid event")
        return CalendarEvent(
            id=str(ev_id),
            title=str(title_out),
            start_at=datetime.fromisoformat(str(start_at).replace("Z", "+00:00")),
            end_at=datetime.fromisoformat(str(end_at).replace("Z", "+00:00")),
        )


def _fake_drive_files(company_id: str) -> List[DriveFile]:
    now = datetime.utcnow().replace(microsecond=0)
    items: List[DriveFile] = []
    for i in range(1, 60):
        items.append(
            DriveFile(id=f"drv-{company_id}-{i}", name=f"File {i}.docx", updated_at=now - timedelta(hours=i))
        )
    return items


def _google_drive_recent_items(token: str, page: int, page_size: int) -> tuple[List[DriveFile], bool]:
    """Archivos recientes de Drive ordenados por modificados desc."""
    next_token: Optional[str] = None
    with httpx.Client(timeout=10) as client:
        for _ in range(1, page):
            params = {
                "q": "trashed=false",
                "orderBy": "modifiedTime desc",
                "pageSize": page_size,
                "fields": "nextPageToken, files(id,name,modifiedTime)",
            }
            if next_token:
                params["pageToken"] = next_token
            r = client.get(
                "https://www.googleapis.com/drive/v3/files",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
            )
            if r.status_code != 200:
                raise HTTPException(status_code=401, detail="drive api failed")
            data = r.json()
            next_token = data.get("nextPageToken")
            if not next_token:
                break

        params = {
            "q": "trashed=false",
            "orderBy": "modifiedTime desc",
            "pageSize": page_size,
            "fields": "nextPageToken, files(id,name,modifiedTime)",
        }
        if next_token:
            params["pageToken"] = next_token
        r = client.get(
            "https://www.googleapis.com/drive/v3/files",
            headers={"Authorization": f"Bearer {token}"},
            params=params,
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="drive api failed")
        data = r.json()
        items: List[DriveFile] = []
        for f in data.get("files", [])[:page_size]:
            try:
                items.append(
                    DriveFile(
                        id=f.get("id", ""),
                        name=f.get("name", ""),
                        updated_at=datetime.fromisoformat(str(f.get("modifiedTime")).replace("Z", "+00:00")),
                    )
                )
            except Exception:
                continue
        has_next = bool(data.get("nextPageToken"))
        return items, has_next


def _fake_gmail_threads(company_id: str) -> List[GmailThread]:
    now = datetime.utcnow().replace(microsecond=0)
    items: List[GmailThread] = []
    for i in range(1, 42):
        items.append(
            GmailThread(id=f"gml-{company_id}-{i}", subject=f"Subject {i}", last_message_at=now - timedelta(minutes=5 * i))
        )
    return items


def _google_gmail_threads_recent_items(token: str, page: int, page_size: int) -> tuple[List[GmailThread], bool]:
    """Lista hilos recientes de Gmail y enriquece con subject y fecha del último mensaje."""
    next_token: Optional[str] = None
    with httpx.Client(timeout=10) as client:
        for _ in range(1, page):
            params = {"maxResults": page_size}
            if next_token:
                params["pageToken"] = next_token
            r = client.get(
                "https://gmail.googleapis.com/gmail/v1/users/me/threads",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
            )
            if r.status_code != 200:
                raise HTTPException(status_code=401, detail="gmail api failed")
            data = r.json()
            next_token = data.get("nextPageToken")
            if not next_token:
                break

        params = {"maxResults": page_size}
        if next_token:
            params["pageToken"] = next_token
        r = client.get(
            "https://gmail.googleapis.com/gmail/v1/users/me/threads",
            headers={"Authorization": f"Bearer {token}"},
            params=params,
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="gmail api failed")
        data = r.json()
        threads = data.get("threads", [])[:page_size]
        items: List[GmailThread] = []
        # Enriquecer cada hilo con subject y fecha del último mensaje
        for th in threads:
            tid = th.get("id")
            subj = th.get("snippet") or ""
            last_dt = None
            try:
                tr = client.get(
                    f"https://gmail.googleapis.com/gmail/v1/users/me/threads/{tid}",
                    headers={"Authorization": f"Bearer {token}"},
                    params={"format": "full"},
                )
                if tr.status_code == 200:
                    tdata = tr.json()
                    msgs = tdata.get("messages", [])
                    if msgs:
                        last = msgs[-1]
                        headers = {h.get("name"): h.get("value") for h in last.get("payload", {}).get("headers", [])}
                        subj = headers.get("Subject", subj)
                        date_hdr = headers.get("Date")
                        if date_hdr:
                            try:
                                # Gmail Date ej: Tue, 14 Jan 2025 10:25:36 +0000
                                last_dt = datetime.strptime(date_hdr[:25], "%a, %d %b %Y %H:%M:%S")
                            except Exception:
                                last_dt = None
            except Exception:
                pass
            try:
                items.append(
                    GmailThread(
                        id=str(tid or ""),
                        subject=str(subj or ""),
                        last_message_at=last_dt or datetime.utcnow(),
                    )
                )
            except Exception:
                continue
        has_next = bool(data.get("nextPageToken"))
        return items, has_next


@router.get(
    "/calendar/today",
    response_model=Paginated[CalendarEvent],
    summary="Eventos de calendario del día (paginado)",
    openapi_extra={
        "responses": {
            200: {
                "description": "Respuesta paginada uniforme",
                "content": {
                    "application/json": {
                        "example": {
                            "page": 1,
                            "page_size": 20,
                            "total": 36,
                            "items": [
                                {
                                    "id": "cal-abc-1",
                                    "title": "Event 1",
                                    "start_at": "2025-01-01T09:00:00Z",
                                    "end_at": "2025-01-01T09:25:00Z",
                                }
                            ],
                        }
                    }
                },
            }
        }
    },
)
def calendar_today(
    page: int | None = Query(default=1, ge=1, description="Página (>=1)"),
    page_size: int | None = Query(default=20, ge=1, le=50, description="Tamaño de página (1–50)"),
    current: CurrentUser = Depends(get_current_user),
) -> Paginated[CalendarEvent]:
    _require_google_integration(current.company_id)
    p, s = clamp_pagination(page, page_size)

    token = _get_access_token(current.company_id)
    items, has_next = _google_calendar_today_items(token, p, s)
    # Aproximar total: páginas completas anteriores + actuales + posible siguiente
    approx_total = (p - 1) * s + len(items) + (s if has_next else 0)
    res = Paginated[CalendarEvent](page=p, page_size=s, total=approx_total, items=items)

    request_log(
        "sync_job_log",
        job_type="calendar_today",
        company_id=current.company_id,
        page=res.page,
        page_size=res.page_size,
        total=res.total,
    )
    return res


@router.post(
    "/calendar/events",
    response_model=CalendarEvent,
    summary="Crea un evento en Google Calendar (primary)",
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/json": {
                    "example": {
                        "title": "Reunión de equipo",
                        "start_at": "2025-01-10T09:00:00Z",
                        "end_at": "2025-01-10T10:00:00Z",
                    }
                }
            },
        },
        "responses": {
            201: {
                "description": "Evento creado",
            }
        },
    },
)
def calendar_create_event(
    body: CreateCalendarEventRequest = Body(...),
    current: CurrentUser = Depends(get_current_user),
) -> CalendarEvent:
    """Crea un evento usando el token de integración de Google. Requiere scope calendar.events."""
    _require_google_integration(current.company_id)
    if body.end_at <= body.start_at:
        raise HTTPException(status_code=400, detail="end must be after start")

    token = _get_access_token(current.company_id)
    # Convertir a ISO con Z (UTC) para Google
    s_iso = body.start_at.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    e_iso = body.end_at.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    ev = _google_calendar_insert_event(token, body.title, s_iso, e_iso, body.color_id)

    request_log(
        "sync_job_log",
        job_type="calendar_create_event",
        company_id=current.company_id,
        start_at=s_iso,
        end_at=e_iso,
        title=body.title,
        event_id=ev.id,
    )
    # 201 Created es más preciso, pero FastAPI devolverá 200 a menos que usemos Response directamente
    return ev


@router.get(
    "/calendar/range",
    response_model=Paginated[CalendarEvent],
    summary="Eventos de calendario en rango (paginado)",
    openapi_extra={
        "responses": {
            200: {
                "description": "Respuesta paginada uniforme",
                "content": {
                    "application/json": {
                        "example": {
                            "page": 1,
                            "page_size": 200,
                            "total": 400,
                            "items": [
                                {
                                    "id": "cal-xyz-1",
                                    "title": "Reunión",
                                    "start_at": "2025-01-10T09:00:00Z",
                                    "end_at": "2025-01-10T09:25:00Z",
                                }
                            ],
                        }
                    }
                },
            }
        }
    },
)
def calendar_range(
    start: str,
    end: str,
    page: int | None = Query(default=1, ge=1, description="Página (>=1)"),
    page_size: int | None = Query(default=200, ge=1, le=400, description="Tamaño de página (1–400)"),
    current: CurrentUser = Depends(get_current_user),
) -> Paginated[CalendarEvent]:
    """Eventos de Google Calendar dentro de un rango de fechas ISO (UTC)."""
    _require_google_integration(current.company_id)

    # Parsear fechas ISO (acepta sufijo Z)
    try:
        start_dt = datetime.fromisoformat(start.replace("Z", "+00:00"))
        end_dt = datetime.fromisoformat(end.replace("Z", "+00:00"))
    except Exception:
        raise HTTPException(status_code=400, detail="invalid date range")
    if end_dt <= start_dt:
        raise HTTPException(status_code=400, detail="end must be after start")

    p, s = clamp_pagination(page, page_size)
    token = _get_access_token(current.company_id)
    items, has_next = _google_calendar_range_items(token, start_dt, end_dt, p, s)
    approx_total = (p - 1) * s + len(items) + (s if has_next else 0)
    res = Paginated[CalendarEvent](page=p, page_size=s, total=approx_total, items=items)

    request_log(
        "sync_job_log",
        job_type="calendar_range",
        company_id=current.company_id,
        page=res.page,
        page_size=res.page_size,
        total=res.total,
        start=start,
        end=end,
    )
    return res


@router.get(
    "/drive/recent",
    response_model=Paginated[DriveFile],
    summary="Archivos recientes de Drive (paginado)",
    openapi_extra={
        "responses": {
            200: {
                "description": "Respuesta paginada uniforme",
                "content": {
                    "application/json": {
                        "example": {
                            "page": 1,
                            "page_size": 20,
                            "total": 60,
                            "items": [
                                {
                                    "id": "drv-abc-1",
                                    "name": "File 1.docx",
                                    "updated_at": "2025-01-01T08:00:00Z",
                                }
                            ],
                        }
                    }
                },
            }
        }
    },
)
def drive_recent(
    page: int | None = Query(default=1, ge=1, description="Página (>=1)"),
    page_size: int | None = Query(default=20, ge=1, le=50, description="Tamaño de página (1–50)"),
    current: CurrentUser = Depends(get_current_user),
) -> Paginated[DriveFile]:
    _require_google_integration(current.company_id)
    p, s = clamp_pagination(page, page_size)

    token = _get_access_token(current.company_id)
    items, has_next = _google_drive_recent_items(token, p, s)
    approx_total = (p - 1) * s + len(items) + (s if has_next else 0)
    res = Paginated[DriveFile](page=p, page_size=s, total=approx_total, items=items)

    request_log(
        "sync_job_log",
        job_type="drive_recent",
        company_id=current.company_id,
        page=res.page,
        page_size=res.page_size,
        total=res.total,
    )
    return res


@router.get(
    "/gmail/threads/recent",
    response_model=Paginated[GmailThread],
    summary="Hilos recientes de Gmail (paginado)",
    openapi_extra={
        "responses": {
            200: {
                "description": "Respuesta paginada uniforme",
                "content": {
                    "application/json": {
                        "example": {
                            "page": 1,
                            "page_size": 20,
                            "total": 42,
                            "items": [
                                {
                                    "id": "gml-abc-1",
                                    "subject": "Subject 1",
                                    "last_message_at": "2025-01-01T07:00:00Z",
                                }
                            ],
                        }
                    }
                },
            }
        }
    },
)
def gmail_threads_recent(
    page: int | None = Query(default=1, ge=1, description="Página (>=1)"),
    page_size: int | None = Query(default=20, ge=1, le=50, description="Tamaño de página (1–50)"),
    current: CurrentUser = Depends(get_current_user),
) -> Paginated[GmailThread]:
    _require_google_integration(current.company_id)
    p, s = clamp_pagination(page, page_size)

    token = _get_access_token(current.company_id)
    items, has_next = _google_gmail_threads_recent_items(token, p, s)
    approx_total = (p - 1) * s + len(items) + (s if has_next else 0)
    res = Paginated[GmailThread](page=p, page_size=s, total=approx_total, items=items)

    request_log(
        "sync_job_log",
        job_type="gmail_threads_recent",
        company_id=current.company_id,
        page=res.page,
        page_size=res.page_size,
        total=res.total,
    )
    return res