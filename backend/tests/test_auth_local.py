from http import HTTPStatus

from fastapi.testclient import TestClient

from src.main import app


client = TestClient(app)


def test_sign_up_admin_without_company_id_then_sign_in_and_me():
    # Sign up admin (no company_id provided -> creates company)
    r = client.post(
        "/auth/sign-up",
        json={
            "email": "admin@example.com",
            "password": "supersecure123",
            "full_name": "Admin User",
            "company_name": "Acme Co",
        },
    )
    assert r.status_code == HTTPStatus.OK
    token = r.json()["access_token"]

    # Sign-in with same credentials
    r2 = client.post(
        "/auth/sign-in",
        json={"email": "admin@example.com", "password": "supersecure123"},
    )
    assert r2.status_code == HTTPStatus.OK
    token2 = r2.json()["access_token"]

    # /me must return company_id
    r3 = client.get("/auth/me", headers={"Authorization": f"Bearer {token2}"})
    assert r3.status_code == HTTPStatus.OK
    data = r3.json()
    assert "company_id" in data and isinstance(data["company_id"], str)
    assert data["email"] == "admin@example.com"

    # Verify company/me endpoint succeeds with correct company_id
    r4 = client.get(f"/auth/company/{data['company_id']}/me", headers={"Authorization": f"Bearer {token2}"})
    assert r4.status_code == HTTPStatus.OK


def test_sign_up_duplicate_email_in_same_company_returns_400():
    # Create a company with admin
    r = client.post(
        "/auth/sign-up",
        json={
            "email": "member@example.com",
            "password": "pass123456",
            "full_name": "Member One",
            "company_name": "Beta Co",
        },
    )
    assert r.status_code == HTTPStatus.OK

    # Get company_id from /me
    token = r.json()["access_token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"}).json()
    company_id = me["company_id"]

    # Sign up another user with same email in same company -> 400
    r2 = client.post(
        "/auth/sign-up",
        json={
            "email": "member@example.com",
            "password": "pass654321",
            "full_name": "Member Two",
            "company_id": company_id,
        },
    )
    assert r2.status_code == HTTPStatus.BAD_REQUEST


def test_sign_in_invalid_password_returns_401():
    r = client.post(
        "/auth/sign-up",
        json={
            "email": "userx@example.com",
            "password": "okpassword",
            "full_name": "User X",
            "company_name": "Gamma Co",
        },
    )
    assert r.status_code == HTTPStatus.OK

    # Wrong password
    r2 = client.post(
        "/auth/sign-in",
        json={"email": "userx@example.com", "password": "wrong"},
    )
    assert r2.status_code == HTTPStatus.UNAUTHORIZED


def test_sign_out_placeholder_200():
    r = client.post("/auth/sign-out")
    assert r.status_code == HTTPStatus.OK


def test_company_me_forbidden_on_cross_company_access():
    # Create two users in different companies
    ra = client.post(
        "/auth/sign-up",
        json={"email": "a@example.com", "password": "passA12345", "full_name": "A", "company_name": "A Co"},
    )
    rb = client.post(
        "/auth/sign-up",
        json={"email": "b@example.com", "password": "passB12345", "full_name": "B", "company_name": "B Co"},
    )
    token_a = ra.json()["access_token"]
    company_a = client.get("/auth/me", headers={"Authorization": f"Bearer {token_a}"}).json()["company_id"]
    company_b = client.get("/auth/me", headers={"Authorization": f"Bearer {rb.json()['access_token']}"}).json()["company_id"]

    # User A tries to access company B -> 403
    r = client.get(f"/auth/company/{company_b}/me", headers={"Authorization": f"Bearer {token_a}"})
    assert r.status_code == HTTPStatus.FORBIDDEN