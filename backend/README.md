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
- `GET /hubspot/health` → prueba de conexión HubSpot. Responde `{ok:true}` con token válido.
- `GET /hubspot/counts` → métricas básicas: `{contacts:number, deals:number, tickets:number}`.
- `GET /hubspot/contacts` → listado y búsqueda de contactos (`?q=&limit=`).

## CORS
- Configura `ALLOWED_ORIGINS` en `.env` con orígenes permitidos separados por comas.

## Variables de entorno
- Añade `HUBSPOT_TOKEN` en `backend/.env` (no lo compartas ni lo expongas en el frontend).
- Ejemplo:
```
HUBSPOT_TOKEN= <tu_token_privado>
ALLOWED_ORIGINS=http://localhost:5173
```

## Arranque
- Servidor local: `uvicorn src.main:app --reload --port 8000`
- Probar salud: `GET http://localhost:8000/hubspot/health` → debe retornar `{ok:true}` si el token es válido.

## Logs
- Formato JSON mediante `structlog`. Cada request incluye `request_id`, `duration_ms` y `status_code`.