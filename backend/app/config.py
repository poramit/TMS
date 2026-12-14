"""Application configuration loaded from environment variables or .env."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    APP_NAME: str = "BNS Group Tender Management System"
    APP_ENV: str = "development"
    DATABASE_URL: str = "mysql+pymysql://root:password@localhost:3306/bns_tms?charset=utf8mb4"
    SECRET_KEY: str = "dev-secret-change-in-production"
    UPLOAD_DIR: str = str(BASE_DIR / "storage" / "uploads")
    EXPORT_DIR: str = str(BASE_DIR / "storage" / "exports")
    CORS_ORIGINS: str = "*"
    FUZZY_MATCH_AUTO_THRESHOLD: float = 88.0
    FUZZY_MATCH_REVIEW_THRESHOLD: float = 70.0

    model_config = SettingsConfigDict(env_file=str(BASE_DIR / ".env"), extra="ignore")


settings = Settings()

Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
Path(settings.EXPORT_DIR).mkdir(parents=True, exist_ok=True)
