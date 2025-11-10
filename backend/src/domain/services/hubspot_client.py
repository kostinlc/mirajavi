import os
import httpx
import logging
from typing import Any, Dict, Optional

from ...core.config import settings

BASE_URL = "https://api.hubapi.com"
logger = logging.getLogger("hubspot")

class HubspotClient:
    def __init__(self, token: Optional[str] = None) -> None:
        # Preferir settings (pydantic .env), luego override explícito, luego entorno
        env_token = os.getenv("HUBSPOT_TOKEN", "")
        self.token = (token or settings.HUBSPOT_TOKEN or env_token).strip()
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
        }
        # Confía en variables de entorno (HTTP(S)_PROXY), aumenta timeout
        self.client = httpx.AsyncClient(
            base_url=BASE_URL,
            headers=self.headers,
            timeout=httpx.Timeout(30.0),
            trust_env=True,
        )

    async def close(self):
        await self.client.aclose()

    async def hs_test_connection(self) -> Dict[str, Any]:
        # POST crm/v3/objects/contacts/search {"limit":1}
        try:
            res = await self.client.post("/crm/v3/objects/contacts/search", json={"limit": 1})
            if res.status_code == 200:
                return {"ok": True}
            if res.status_code in (401, 403):
                return {"ok": False, "error": "auth"}
            return {"ok": False, "error": "hubspot", "status": res.status_code}
        except httpx.HTTPError as e:
            logger.warning("HubSpot network error on health: %s", str(e))
            return {"ok": False, "error": "network", "detail": str(e)}

    async def _count(self, path: str) -> int:
        try:
            res = await self.client.post(path, json={"limit": 1})
            if res.status_code == 200:
                data = res.json()
                total = int(data.get("total", 0))
                return total
        except httpx.HTTPError as e:
            logger.warning("HubSpot network error on count %s: %s", path, str(e))
        return 0

    async def hs_counts(self) -> Dict[str, int]:
        contacts = await self._count("/crm/v3/objects/contacts/search")
        deals = await self._count("/crm/v3/objects/deals/search")
        tickets = await self._count("/crm/v3/objects/tickets/search")
        return {"contacts": contacts, "deals": deals, "tickets": tickets}

    async def hs_list_contacts(self, query: Optional[str], limit: int = 20) -> Dict[str, Any]:
        payload = {
            "limit": max(1, min(limit, 100)),
            "properties": ["email", "firstname", "lastname", "createdate"],
            "sorts": [{"propertyName": "createdate", "direction": "DESC"}],
        }
        if query:
            payload["filterGroups"] = [
                {
                    "filters": [
                        {
                            "propertyName": "email",
                            "operator": "CONTAINS",
                            "value": query,
                        }
                    ]
                }
            ]
        try:
            res = await self.client.post("/crm/v3/objects/contacts/search", json=payload)
            if res.status_code == 200:
                return res.json()
            if res.status_code == 400:
                # Fallback: minimizar payload y reintentar listado básico
                minimal_payload = {"limit": max(1, min(limit, 100))}
                res2 = await self.client.post("/crm/v3/objects/contacts/search", json=minimal_payload)
                if res2.status_code == 200:
                    return res2.json()
                return {"results": [], "error": "hubspot", "status": res2.status_code}
            if res.status_code in (401, 403):
                return {"results": [], "error": "auth"}
            return {"results": [], "error": "hubspot", "status": res.status_code}
        except httpx.HTTPError as e:
            logger.warning("HubSpot network error on contacts: %s", str(e))
            return {"results": [], "error": "network", "detail": str(e)}