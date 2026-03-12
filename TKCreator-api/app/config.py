"""
TKCreator API Configuration
"""
from pydantic_settings import BaseSettings
from typing import Optional
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""

    # Application
    APP_NAME: str = "TKCreator API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    API_PREFIX: str = "/api/v1"

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Supabase
    SUPABASE_URL: str
    SUPABASE_ANON_KEY: str
    SUPABASE_SERVICE_KEY: str
    SUPABASE_DB_URL: str

    # JWT
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # SMS (Aliyun)
    ALIYUN_ACCESS_KEY_ID: Optional[str] = None
    ALIYUN_ACCESS_KEY_SECRET: Optional[str] = None
    SMS_SIGN_NAME: str = "TKCreator"
    SMS_TEMPLATE_CODE: str = "SMS_123456789"

    # Storage
    STORAGE_ENDPOINT: Optional[str] = None
    STORAGE_BUCKET: str = "assets"
    STORAGE_ACCESS_KEY: Optional[str] = None
    STORAGE_SECRET_KEY: Optional[str] = None

    # TikTok Integration
    TIKTOK_CLIENT_KEY: Optional[str] = None
    TIKTOK_CLIENT_SECRET: Optional[str] = None
    TIKTOK_REDIRECT_URI: str = "http://localhost:8000/api/v1/tiktok/callback"

    # Trigger.dev
    TRIGGER_API_KEY: Optional[str] = None
    TRIGGER_API_URL: str = "https://api.trigger.dev"

    # AI Services (Mock for now)
    SORA2_API_KEY: Optional[str] = None
    VEO3_API_KEY: Optional[str] = None
    NANO_BANANA_API_KEY: Optional[str] = None
    FLUX_API_KEY: Optional[str] = None  # Flux原生分组密钥，用于Flux系列模型

    # Credits configuration
    INITIAL_CREDITS: int = 20
    CREDITS_EXPIRE_DAYS: int = 30

    # Task configuration
    MAX_CONCURRENT_TASKS: int = 5
    TASK_TIMEOUT_SECONDS: int = 600

    # CORS
    CORS_ORIGINS: str = "*"

    # Development mode
    MOCK_MODE: bool = False  # Set to True to bypass Supabase and use in-memory storage

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()


settings = get_settings()
