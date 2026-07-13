from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import model_validator


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    frontend_url: str = "http://localhost:3000"

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_anon_key: str = ""
    database_url: str = ""

    github_client_id: str = ""
    github_client_secret: str = ""
    github_oauth_redirect_uri: str = "http://localhost:8000/api/auth/github/callback"

    anthropic_api_key: str = ""
    voyage_api_key: str = ""

    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7

    @model_validator(mode="after")
    def _require_jwt_secret_outside_dev(self) -> "Settings":
        if self.environment != "development" and not self.jwt_secret:
            raise ValueError(
                "JWT_SECRET must be set outside development - an empty secret makes "
                "session tokens forgeable."
            )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
