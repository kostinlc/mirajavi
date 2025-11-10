from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models.user import User


def get_user_by_company_email(session: Session, company_id: str, email: str) -> Optional[User]:
    stmt = select(User).where(User.company_id == company_id, User.email == email)
    return session.execute(stmt).scalar_one_or_none()


def get_users_by_email(session: Session, email: str) -> list[User]:
    stmt = select(User).where(User.email == email)
    return list(session.execute(stmt).scalars())


def get_user_by_id_company(session: Session, user_id: str, company_id: str) -> Optional[User]:
    stmt = select(User).where(User.id == user_id, User.company_id == company_id)
    return session.execute(stmt).scalar_one_or_none()


def create_user(
    session: Session,
    *,
    id: str,
    email: str,
    full_name: str,
    company_id: str,
    role: str,
    password_hash: bytes,
) -> User:
    user = User(
        id=id,
        email=email,
        full_name=full_name,
        company_id=company_id,
        role=role,
        password_hash=password_hash,
    )
    session.add(user)
    session.flush()  # asegura que se asigne en la sesión
    return user


def update_last_login(session: Session, user: User) -> None:
    user.last_login_at = datetime.now(timezone.utc)
    session.add(user)
    session.flush()