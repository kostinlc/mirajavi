from fastapi import APIRouter

from ...core.config import settings

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@router.get("/version")
async def version() -> dict:
    return {"name": settings.APP_NAME, "version": settings.APP_VERSION}