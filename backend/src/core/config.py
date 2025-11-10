from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class AppSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        case_sensitive=False,
    )

    # App
    APP_ENV: str = Field(default="development")
    APP_NAME: str = Field(default="MindLytics")
    APP_VERSION: str = Field(default="0.1.0")
    LOG_LEVEL: str = Field(default="INFO")
    REQUEST_TIMEOUT_SECONDS: int = Field(default=30, description="Tiempo máximo por request (segundos)")

    # Frontend / CORS
    FRONTEND_URL: str = Field(default="http://localhost:5173")
    ALLOWED_ORIGINS: str = Field(
        default="https://mindlytics.vercel.app,http://localhost:5173,http://localhost:4173",
        description="Lista separada por comas de orígenes permitidos",
    )

    # Seguridad / JWT
    SECRET_KEY: str = Field(default="changeme")
    JWT_EXP_MIN: int = Field(default=60)
    ALLOWED_EMAIL_DOMAINS: str = Field(
        default="",
        description="Lista separada por comas de dominios de email permitidos (opcional)",
    )
    ALLOWED_EMAILS: str = Field(
        default="",
        description="Lista separada por comas de emails permitidos explícitamente (opcional)",
    )

    # Proveedores externos
    SUPABASE_URL: str = Field(default="")
    SUPABASE_DB_URI: str = Field(default="")
    GOOGLE_CLIENT_ID: str = Field(default="")
    GOOGLE_CLIENT_SECRET: str = Field(default="")
    GOOGLE_REDIRECT_URI: str = Field(default="")
    OPENAI_API_KEY: str = Field(default="")
    HUBSPOT_TOKEN: str = Field(default="")
    AI_PROVIDER: str = Field(default="openai")
    AI_CHEAP_MODEL: str = Field(default="gpt-4o-mini")
    AI_PREMIUM_MODEL: str = Field(default="gpt-4o")
    AI_CHEAP_COST_PER_1K_TOKENS_CLP: int = Field(default=15, description="Costo estimado por 1k tokens para modelo barato (CLP)")
    AI_PREMIUM_COST_PER_1K_TOKENS_CLP: int = Field(default=60, description="Costo estimado por 1k tokens para modelo premium (CLP)")
    AI_MAX_COST_PER_USER_DAY_CLP: int = Field(default=2000)
    AI_MAX_COST_PER_COMPANY_MONTH_CLP: int = Field(default=100000)

    # Infra
    DATABASE_URL: str = Field(default="sqlite:///./db.sqlite3")
    REDIS_URL: str = Field(default="redis://localhost:6379/0")
    RATE_LIMIT_PER_MINUTE: int = Field(default=60)
    RATE_LIMIT_PER_HOUR: int = Field(default=1000)

    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    def allowed_email_domains_list(self) -> List[str]:
        return [d.strip().lower() for d in self.ALLOWED_EMAIL_DOMAINS.split(",") if d.strip()]

    def allowed_emails_list(self) -> List[str]:
        return [e.strip().lower() for e in self.ALLOWED_EMAILS.split(",") if e.strip()]


settings = AppSettings()