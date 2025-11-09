# Base de datos y migraciones (A5)

Este documento describe la configuración de Alembic y la migración que introduce la tabla `users` con los requisitos solicitados.

## Configuración
- `backend/alembic.ini` define `script_location=alembic` y `sqlalchemy.url` por defecto `sqlite:///./db.sqlite3`.
- `backend/alembic/env.py` usa `DATABASE_URL` si está presente en `.env` y apunta la metadata a `src/db/base.py`.
- En desarrollo, se usa SQLite local (`backend/db.sqlite3`). En producción puedes ajustar `DATABASE_URL` (por ejemplo, PostgreSQL).

### Variables
- `DATABASE_URL` en `backend/.env`: `sqlite:///./db.sqlite3` (desarrollo).

## Esquema `users`
- `id` (`String(36)`, PK)
- `email` (`String(255)`, NOT NULL)
- `full_name` (`String(255)`, NOT NULL)
- `company_id` (`String(36)`, NOT NULL)
- `role` (`String(20)`, NOT NULL)
- `password_hash` (`LargeBinary`, NOT NULL)
- `last_login_at` (`DateTime(timezone=True)`, NULL, en UTC)
- Único compuesto: `users(company_id, email)` con nombre `uq_users_company_email`.

> Nota: El requerimiento "password_hash NOT NULL para usuarios locales" se satisface con `NOT NULL`. Para usuarios OAuth, se recomienda almacenar un valor vacío/dummy si se quieren filas sin contraseña (en el MVP se usa `b""`). Si a futuro se diferencia por `auth_type`, se puede añadir un `CHECK` condicional.

## Migración A5
- Archivo: `backend/alembic/versions/20241109_000001_a5_users_init.py`
- Acciones: crea tabla `users`, PK en `id`, índice único `(company_id,email)`, `last_login_at` con zona horaria.

## Cómo aplicar
```bash
cd backend
pip install -e .
alembic upgrade head
```

## Validación del índice único
- Insertar dos filas con misma combinación `(company_id,email)` debe fallar en la segunda inserción por `UNIQUE constraint`.
- Ejemplo (Python/SQLAlchemy) usado para validar:

```python
from sqlalchemy import create_engine, text
engine = create_engine('sqlite:///./db.sqlite3')
with engine.begin() as conn:
    conn.execute(text("""
        INSERT INTO users (id,email,full_name,company_id,role,password_hash,last_login_at)
        VALUES ('user-1','user@example.com','Test','comp-1','member',x'616263',NULL)
    """))

try:
    with engine.begin() as conn:
        conn.execute(text("""
            INSERT INTO users (id,email,full_name,company_id,role,password_hash,last_login_at)
            VALUES ('user-2','user@example.com','Test2','comp-1','member',x'78797a',NULL)
        """))
    print('Second insert unexpectedly succeeded')
except Exception as e:
    print('Second insert failed as expected:', e)
```

## Consideraciones futuras
- Si se agrega `companies` como tabla, se puede añadir FK `users.company_id -> companies.id`.
- Para auditar `last_login_at` automáticamente, se puede actualizar en el flujo de login (local y OAuth).