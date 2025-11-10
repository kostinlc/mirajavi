from fastapi import APIRouter, Query
# Eliminado import no utilizado y potencialmente ausente: ErrorResponse
from ...domain.services.hubspot_client import HubspotClient

router = APIRouter()

@router.get("/hubspot/health")
async def hubspot_health():
    client = HubspotClient()
    try:
        return await client.hs_test_connection()
    finally:
        await client.close()

@router.get("/hubspot/counts")
async def hubspot_counts():
    client = HubspotClient()
    try:
        return await client.hs_counts()
    finally:
        await client.close()

@router.get("/hubspot/contacts")
async def hubspot_contacts(q: str | None = Query(default=None), limit: int = Query(default=20, ge=1, le=100)):
    client = HubspotClient()
    try:
        return await client.hs_list_contacts(q, limit)
    finally:
        await client.close()