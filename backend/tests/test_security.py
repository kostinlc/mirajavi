from http import HTTPStatus

from fastapi.testclient import TestClient

from src.main import app


client = TestClient(app)


def test_security_headers_present():
    r = client.get("/health")
    assert r.status_code == HTTPStatus.OK
    headers = r.headers
    assert headers.get("X-Content-Type-Options") == "nosniff"
    assert headers.get("X-Frame-Options") == "DENY"
    assert headers.get("Referrer-Policy") == "no-referrer"
    assert headers.get("Permissions-Policy") == "geolocation=(), microphone=(), camera=()"


def test_cors_allowed_origin():
    origin = "http://localhost:5173"
    r = client.get("/health", headers={"Origin": origin})
    # Starlette sets ACAO when origin is allowed
    assert r.headers.get("access-control-allow-origin") == origin


def test_cors_disallowed_origin():
    origin = "http://malicious.example"
    r = client.get("/health", headers={"Origin": origin})
    # Not allowed → header should be absent
    assert r.headers.get("access-control-allow-origin") is None