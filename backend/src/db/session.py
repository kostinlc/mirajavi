from __future__ import annotations

from contextlib import contextmanager
from typing import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from ..core.config import settings


def _database_url() -> str:
    # Preferir Supabase si está configurado, si no usar DATABASE_URL
    return settings.SUPABASE_DB_URI or settings.DATABASE_URL


# Crear engine con pre_ping para detectar conexiones muertas
ENGINE = create_engine(
    _database_url(),
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(bind=ENGINE, autoflush=False, autocommit=False, expire_on_commit=False)


def get_session() -> Iterator[Session]:
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@contextmanager
def session_scope() -> Iterator[Session]:
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()