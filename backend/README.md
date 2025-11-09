# MindLytics Backend (FastAPI)

Esqueleto seguro y consistente para iniciar el backend de MindLytics.

## Requisitos
- Python 3.12

## Configuración y ejecución local
```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -U pip
pip install -e .
cp .env.example .env
uvicorn src.main:app --reload
```

## Endpoints disponibles
- `GET /health` → estado del servicio
- `GET /version` → nombre y versión de la aplicación

## CORS
- Configura `ALLOWED_ORIGINS` en `.env` con orígenes permitidos separados por comas.

## Logs
- Formato JSON mediante `structlog`. Cada request incluye `request_id`, `duration_ms` y `status_code`.