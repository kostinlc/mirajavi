from http import HTTPStatus

from fastapi.testclient import TestClient
from jose import jwt

from src.main import app
from src.core.security import create_access_token, hash_password, verify_password
from src.core.config import settings


client = TestClient(app)


def test_hash_verify_bcrypt():
    h = hash_password("secret123")
    assert verify_password("secret123", h)
    assert not verify_password("wrong", h)


def test_create_access_token_includes_company_id():
    token = create_access_token({"sub": "user-1", "company_id": "comp-1", "role": "admin"}, expires_minutes=5)
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])  # type: ignore[arg-type]
    assert payload.get("company_id") == "comp-1"


def test_dependency_current_user_fails_with_expired_token():
    # exp minutes = 0 -> exp inmediato
    token = create_access_token({"sub": "user-x", "company_id": "comp-x", "role": "member"}, expires_minutes=0)
    r = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code in (HTTPStatus.UNAUTHORIZED, HTTPStatus.FORBIDDEN)