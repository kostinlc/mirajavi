import time
from uuid import uuid4

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from fastapi import HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .api.routers.health import router as health_router
from .api.routers.auth_local import router as auth_local_router
from .api.routers.auth_google import router as auth_google_router
from .api.routers.signals import router as signals_router
from .api.routers.integrations import router as integrations_router
from .api.routers.crm import router as crm_router
from .api.routers.ai import router as ai_router
from .api.routers.hubspot import router as hubspot_router
from .api.routers.calendar import router as calendar_router
from .core.config import settings
from .core.logging import configure_logging, request_log

MAX_REQUEST_SIZE_BYTES = 2 * 1024 * 1024  # 2MB


def create_app() -> FastAPI:
    configure_logging(level=settings.LOG_LEVEL)

    app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION)

    # Error shape común
    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        code_map = {
            401: "UNAUTHORIZED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            429: "RATE_LIMITED",
        }
        message = str(exc.detail) if exc.detail else "HTTP error"
        code = code_map.get(exc.status_code, "HTTP_ERROR")
        return JSONResponse(status_code=exc.status_code, content={
            "error": {
                "code": code,
                "message": message,
                "details": {},
            }
        })

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list(),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    # Security headers middleware
    @app.middleware("http")
    async def security_headers_middleware(request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        response.headers["Server"] = "MindLytics"
        return response

    # Request size limit middleware
    @app.middleware("http")
    async def request_size_limit_middleware(request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > MAX_REQUEST_SIZE_BYTES:
            return Response(status_code=413, content=b"Request Entity Too Large")
        return await call_next(request)

    # Logging middleware
    @app.middleware("http")
    async def logging_middleware(request: Request, call_next):
        request_id = str(uuid4())
        start = time.perf_counter()
        response: Response = await call_next(request)
        duration_ms = int((time.perf_counter() - start) * 1000)
        response.headers["X-Request-ID"] = request_id
        # No incluir headers/authorization en logs
        request_log(
            "request_completed",
            request_id=request_id,
            method=request.method,
            path=request.url.path,
            status_code=response.status_code,
            duration_ms=duration_ms,
        )
        return response

    # Rate limit (placeholder, in-memory)
    rate_state: dict[str, dict[str, int]] = {}

    @app.middleware("http")
    async def rate_limit_middleware(request: Request, call_next):
        # Simple por IP, resetea cada minuto/hora
        now = int(time.time())
        ip = request.client.host if request.client else "unknown"
        minute_bucket = now // 60
        hour_bucket = now // 3600
        s = rate_state.setdefault(ip, {"minute_bucket": minute_bucket, "minute_count": 0, "hour_bucket": hour_bucket, "hour_count": 0})
        if s["minute_bucket"] != minute_bucket:
            s["minute_bucket"] = minute_bucket
            s["minute_count"] = 0
        if s["hour_bucket"] != hour_bucket:
            s["hour_bucket"] = hour_bucket
            s["hour_count"] = 0
        s["minute_count"] += 1
        s["hour_count"] += 1
        if s["minute_count"] > settings.RATE_LIMIT_PER_MINUTE or s["hour_count"] > settings.RATE_LIMIT_PER_HOUR:
            return JSONResponse(status_code=429, content={
                "error": {"code": "RATE_LIMITED", "message": "Try again later", "details": {}}
            })
        return await call_next(request)

    # Timeout middleware
    @app.middleware("http")
    async def timeout_middleware(request: Request, call_next):
        import asyncio

        try:
            return await asyncio.wait_for(call_next(request), timeout=settings.REQUEST_TIMEOUT_SECONDS)
        except asyncio.TimeoutError:
            return Response(status_code=504, content=b"Request Timeout")

    # Routers
    app.include_router(health_router, tags=["health"]) 
    app.include_router(auth_local_router)
    app.include_router(auth_google_router)
    app.include_router(signals_router)
    app.include_router(integrations_router)
    app.include_router(crm_router)
    app.include_router(ai_router)
    app.include_router(hubspot_router)
    app.include_router(calendar_router)
    # Cargar router de settings de forma opcional para evitar fallos de import (pydantic v2)
    try:
        from .api.routers.settings import router as settings_router  # type: ignore
        app.include_router(settings_router)
    except Exception as e:
        # No bloquear el arranque del servidor si falla settings
        request_log("router_settings_load_failed", error=str(e))

    return app


app = create_app()