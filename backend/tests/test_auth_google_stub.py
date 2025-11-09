from http import HTTPStatus
from urllib.parse import urlparse, parse_qs

import httpx
from fastapi.testclient import TestClient

from src.main import app
from src.core.config import settings


client = TestClient(app)


class _StubResp:
    def __init__(self, data: dict):
        self._data = data
        self.status_code = 200
        self.text = ""

    def json(self) -> dict:
        return self._data


async def _fake_post(self, url: str, data=None, **kwargs):
    # Simula intercambio de código por access_token
    return _StubResp({"access_token": "fake-access-token"})


async def _fake_get(self, url: str, headers=None, **kwargs):
    # Simula userinfo de Google
    return _StubResp({
        "email": "stub@example.com",
        "name": "Stub User",
        "sub": "google-sub-1",
        "hd": "example.com",
    })


def test_google_callback_stub_success(monkeypatch):
    # Alinear host del callback con el host de pruebas para evitar swap
    monkeypatch.setattr(settings, "GOOGLE_REDIRECT_URI", "http://testserver/auth/google/callback", raising=False)
    # No seguir redirecciones externas para poder capturar cookie de estado
    r = client.get("/auth/google/start", follow_redirects=False)
    assert r.status_code in (HTTPStatus.FOUND, HTTPStatus.TEMPORARY_REDIRECT, HTTPStatus.SEE_OTHER)

    # Obtener cookie de estado
    state = client.cookies.get("oauth_state")
    assert state and isinstance(state, str)

    # Mockear httpx AsyncClient
    monkeypatch.setattr(httpx.AsyncClient, "post", _fake_post)
    monkeypatch.setattr(httpx.AsyncClient, "get", _fake_get)

    # Simular callback correcto con el mismo state y un code ficticio
    r2 = client.get(f"/auth/google/callback?code=fake-code&state={state}", follow_redirects=False)
    assert r2.status_code == HTTPStatus.FOUND

    # Debe redirigir al frontend con token
    loc = r2.headers.get("location")
    assert loc and loc.startswith(settings.FRONTEND_URL.rstrip("/") + "/auth/callback?token=")

    # Validar que hay token presente en query
    parsed = urlparse(loc)
    qs = parse_qs(parsed.query)
    token = qs.get("token", [None])[0]
    assert token and isinstance(token, str) and len(token) > 50