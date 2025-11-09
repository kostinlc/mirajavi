# Security Baseline

This document summarizes baseline guardrails applied across Backend and Frontend to reduce risk without introducing complex features.

## Backend

- CORS strict by `ALLOWED_ORIGINS`:
  - Only origins listed in `ALLOWED_ORIGINS` are allowed.
  - Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
  - Allowed headers: `Authorization, Content-Type`.

- Security headers (added by middleware to all responses):
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: geolocation=(), microphone=(), camera=()` (minimal)
  - `X-Request-ID` header is exposed for tracing.

- Payload limit and timeout:
  - Max request size: 2MB (`413 Request Entity Too Large` if exceeded).
  - Global request timeout: `REQUEST_TIMEOUT_SECONDS` (default 30s) → `504 Request Timeout`.

- Sensitive log redaction:
  - Structlog processor redacts values for keys: `authorization`, `token`, `access_token`, `id_token`, `refresh_token`, `api_key`.
  - Bearer tokens are masked as `Bearer ***`.
  - Middleware logs exclude headers and body.

- Basic rate limiting (placeholder, in-memory):
  - Per-IP counters with minute/hour buckets.
  - Thresholds from env: `RATE_LIMIT_PER_MINUTE`, `RATE_LIMIT_PER_HOUR`.
  - Returns `429 Too Many Requests` when exceeded.
  - For production, replace with Redis or a gateway-level limiter.

- Database engine guidance:
  - Development/Test: use `NullPool`.
  - Production: small pool size; require SSL.
  - Ensure `SUPABASE_DB_URI` includes `?sslmode=require` (example provided in `.env.example`).

## Frontend

- Global 401 handling:
  - On `401` responses, token is cleared and user is redirected to `/login`.

- Avoid token leakage in logs:
  - HTTP client does not log headers/body.
  - Store tokens only in localStorage under a fixed key; no console logging.

- Visible loading and errors:
  - Pages and components can use skeletons and toasts; baseline keeps minimal UI and avoids noisy logs.

## Acceptance

- Security headers present in responses (inspect `/health`).
- CORS restricted to `ALLOWED_ORIGINS` (preflight/Origin header handling).
- Logs do not contain secrets (redaction processor active).
- Documentation exists: `docs/SECURITY_BASELINE.md`.