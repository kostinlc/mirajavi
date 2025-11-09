# Fase 1 — Fundaciones

## Resumen
- Se configuró un monorepo con backend (FastAPI) y frontend (Vite + React + Tailwind).
- Se fijaron puertos estables del frontend (`5173` dev, `4173` preview) con `strictPort`.
- Se aplicaron guardrails de seguridad en el backend: CORS estricto, headers seguros, redacción de secretos, límites y timeout.
- Frontend con manejo global de 401, sin fuga de tokens en logs y tema claro/oscuro por clase.
- Se añadieron ejemplos de variables de entorno y documentación de baseline de seguridad.

## Estructura del repo
```
mindlytics/
├── backend/
│   ├── src/
│   │   ├── main.py          # App FastAPI, middlewares de seguridad
│   │   ├── core/            # config, logging, seguridad, utils
│   │   ├── api/             # rutas (endpoints)
│   │   └── domain/          # modelos/casos de uso
│   ├── tests/               # pruebas (incluye seguridad/CORS)
│   └── .env.example         # variables de entorno backend
├── frontend/
│   ├── src/
│   │   ├── app/             # AppShell y router
│   │   ├── components/      # UI (Button, etc.)
│   │   ├── providers/       # Theme/Auth/Query providers
│   │   └── lib/             # http, storage, errors
│   ├── tailwind.config.ts   # darkMode='class'
│   └── .env.example         # variables de entorno frontend
├── docs/
│   ├── SECURITY_BASELINE.md # medidas de seguridad implementadas
│   └── FASE1_FUNDACIONES.md # este documento
└── infra/                   # placeholder de infraestructura
```

## Variables de entorno

| Variable | Uso | Ejemplo |
|---------|-----|---------|
| `APP_ENV` | Entorno de ejecución | `development` |
| `APP_NAME` | Nombre de la app | `MindLytics` |
| `APP_VERSION` | Versión de la app | `0.1.0` |
| `LOG_LEVEL` | Nivel de logging | `INFO` |
| `FRONTEND_URL` | URL del frontend para CORS | `http://localhost:5173` |
| `ALLOWED_ORIGINS` | Orígenes permitidos (CORS) | `http://localhost:5173` |
| `SECRET_KEY` | Clave para JWT/firmas | `supersecretchangeme` |
| `JWT_EXP_MIN` | Expiración del token (min) | `60` |
| `SUPABASE_URL` | URL del proyecto Supabase | `https://project.supabase.co` |
| `SUPABASE_DB_URI` | Conexión DB (SSL requerido) | `postgresql://user:pass@host:5432/db?sslmode=require` |
| `GOOGLE_CLIENT_ID` | OAuth Google (client id) | `google-client-id` |
| `GOOGLE_CLIENT_SECRET` | OAuth Google (secret) | `google-client-secret` |
| `GOOGLE_REDIRECT_URI` | Callback OAuth | `http://localhost:8000/auth/google/callback` |
| `OPENAI_API_KEY` | API key del proveedor AI | `sk-xxxxx` |
| `AI_PROVIDER` | Proveedor AI | `openai` |
| `AI_CHEAP_MODEL` | Modelo económico | `gpt-4o-mini` |
| `AI_PREMIUM_MODEL` | Modelo premium | `gpt-4o` |
| `AI_MAX_COST_PER_USER_DAY_CLP` | Tope diario por usuario | `2000` |
| `AI_MAX_COST_PER_COMPANY_MONTH_CLP` | Tope mensual por empresa | `100000` |
| `REDIS_URL` | Cache/cola | `redis://localhost:6379/0` |
| `RATE_LIMIT_PER_MINUTE` | Límite por minuto | `60` |
| `RATE_LIMIT_PER_HOUR` | Límite por hora | `1000` |
| `REQUEST_TIMEOUT_SECONDS` | Timeout global requests | `30` |
| `VITE_API_BASE_URL` | Base URL API en frontend | `http://localhost:8000` |

## Guardrails aplicados
- CORS estricto con orígenes controlados y métodos/headers limitados.
- Headers de seguridad: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Límite de payload y timeout global de requests (`REQUEST_TIMEOUT_SECONDS`).
- Rate limiting básico en memoria (minuto/hora).
- Redacción de sensibles en logs (`Authorization`, tokens, API keys) con `structlog`.
- Conexión DB con `sslmode=require` (previene conexiones inseguras).
- Frontend: interceptor global 401 (limpia sesión y redirige), no se loguean tokens.
- Frontend: tema claro/oscuro gobernado por clase (`darkMode: 'class'`) y persistido.
- Frontend: puertos fijos `5173` (dev) y `4173` (preview) con `strictPort`.

## Definition of Done — Fase 1
- [x] CORS restringido a `ALLOWED_ORIGINS` y verificado.
- [x] Headers de seguridad presentes en respuestas.
- [x] Rate limit y timeout activos sin errores.
- [x] Logs sin secretos (valores sensibles redactados).
- [x] `.env.example` actualizados (backend y frontend).
- [x] Puertos del frontend fijos y sin cambios automáticos.
- [x] Documentación creada (`SECURITY_BASELINE.md` y `FASE1_FUNDACIONES.md`).
- [x] Pruebas de seguridad/CORS en backend pasan.
- [x] Frontend maneja 401 global y evita fuga de token en logs.

## Próximos pasos — Fase 2
- Autenticación completa: registro/login, refresh tokens, protección de rutas y roles.
- Gestión de sesión robusta en frontend (persistencia, expiración, reintentos controlados).
- Conexión real a DB con pool y validaciones (SQLAlchemy/Pool + SSL verificado).
- Dashboard inicial: layout, tarjetas de métricas dummy, estado de carga/error visible.
- API del backend para el dashboard (endpoints de ejemplo, paginación, DTOs).
- Pruebas de integración mínimas (auth + dashboard) y monitoreo básico.