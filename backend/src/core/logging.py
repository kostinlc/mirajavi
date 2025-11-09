import logging
from typing import Any, Dict

import structlog


def configure_logging(level: str = "INFO") -> None:
    logging.basicConfig(
        format="%(message)s",
        stream=None,
        level=getattr(logging, level.upper(), logging.INFO),
    )

    structlog.configure(
        processors=[
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.add_log_level,
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            redact_sensitive_processor,
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(
            getattr(logging, level.upper(), logging.INFO)
        ),
        cache_logger_on_first_use=True,
    )


def request_log(event: str, **kwargs: Any) -> None:
    logger = structlog.get_logger()
    logger.info(event, **kwargs)


SENSITIVE_KEYS = {
    "authorization",
    "token",
    "access_token",
    "id_token",
    "refresh_token",
    "api_key",
}


def _mask_value(value: Any) -> Any:
    try:
        if isinstance(value, str):
            if value.lower().startswith("bearer "):
                return "Bearer ***"
            if len(value) > 10:
                return value[:4] + "***" + value[-4:]
            return "***"
    except Exception:
        return "***"
    return "***"


def redact_sensitive_processor(_logger: Any, _method_name: str, event_dict: Dict[str, Any]) -> Dict[str, Any]:
    # Redacta claves sensibles si aparecen en el diccionario del evento
    for key in list(event_dict.keys()):
        if key.lower() in SENSITIVE_KEYS and event_dict.get(key) is not None:
            event_dict[key] = _mask_value(event_dict[key])
    return event_dict