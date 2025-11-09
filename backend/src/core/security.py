from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Union

import bcrypt
from jose import jwt

from .config import settings

ALGORITHM = "HS256"


def create_access_token(subject: Union[str, Dict[str, Any]], expires_minutes: int | None = None) -> str:
    """Crea un JWT en UTC con `exp` y payload suministrado.

    `subject` puede ser un string (se usa como `sub`) o un dict (se mezcla)
    `expires_minutes` permite override del TTL; por defecto `settings.JWT_EXP_MIN`.
    """
    expire_delta = timedelta(minutes=expires_minutes or settings.JWT_EXP_MIN)
    expire = datetime.now(timezone.utc) + expire_delta
    to_encode: Dict[str, Any] = {"exp": expire}
    if isinstance(subject, str):
        to_encode.update({"sub": subject})
    else:
        to_encode.update(subject)
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def hash_password(plain: str) -> bytes:
    """Hashea la contraseña con bcrypt (sal aleatoria)."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(plain.encode("utf-8"), salt)


def verify_password(plain: str, hashed: bytes) -> bool:
    """Verifica una contraseña con bcrypt."""
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed)
    except Exception:
        return False


def validate_email_domain(email: str) -> bool:
    """Valida si el email está permitido según configuración.

    Reglas:
    - Si `ALLOWED_EMAILS` incluye el correo exacto, se permite.
    - Si `ALLOWED_EMAIL_DOMAINS` está vacío, se permite cualquier dominio.
    - Si `ALLOWED_EMAIL_DOMAINS` tiene contenido, se permite sólo si el dominio del email está en la lista.
    """
    email_lower = email.strip().lower()
    # Permitir por lista explícita de emails
    allowed_emails = settings.allowed_emails_list()
    if allowed_emails and email_lower in allowed_emails:
        return True

    # Validar por dominio
    allowed_domains = settings.allowed_email_domains_list()
    if not allowed_domains:
        return True
    try:
        domain = email_lower.split("@", 1)[1]
    except Exception:
        return False
    return domain in allowed_domains