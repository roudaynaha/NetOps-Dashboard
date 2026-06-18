from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    # En mode dev local, utiliser SQLite. En production, PostgreSQL via Docker.
    DATABASE_URL: str = "sqlite:///./netops.db"
    SECRET_KEY: str = "netops-super-secret-key-2024-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 heures
    IP_API_URL: str = "http://ip-api.com/json"
    APP_NAME: str = "NetOps Dashboard"
    VERSION: str = "1.0.0"

    class Config:
        env_file = ".env"


settings = Settings()
