from fastapi import APIRouter

router = APIRouter()

@router.get("/calendar/health")
async def calendar_health():
    return {"ok": True}