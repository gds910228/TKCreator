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

    # Generation channels (rabbit = api.tu-zi.com, ark = Volcengine 火山方舟)
    GENERATION_DEFAULT_CHANNEL: str = "rabbit"
    GENERATION_WATERMARK: bool = False

    # Volcengine Ark (火山方舟)
    ARK_API_KEY: Optional[str] = None
    ARK_BASE_URL: str = "https://ark.cn-beijing.volces.com/api/v3"
    ARK_IMAGE_MODEL: str = "doubao-seedream-5-0-pro-260628"
    ARK_VIDEO_MODEL: str = "doubao-seedance-2-0-mini-260615"
    ARK_TEXT_MODEL: Optional[str] = None

    # Credits configuration
    INITIAL_CREDITS: int = 20
    CREDITS_EXPIRE_DAYS: int = 30

    # Managed Prometheus (VMP) workspace used for application metrics. These
    # come from the platform-provisioned environment, not from os.environ, so
    # they must be declared here to be readable at runtime.
    VMP_WRITE_ENDPOINT: Optional[str] = None
    VMP_QUERY_ENDPOINT: Optional[str] = None
    VMP_BEARER_TOKEN: Optional[str] = None
    VMP_JOB: str = "tkcreator-api"

    # Task configuration
    MAX_CONCURRENT_TASKS: int = 5
    TASK_TIMEOUT_SECONDS: int = 600

    # Daily generation limits (cost control). Images and videos are counted
    # together against the video_tasks table, using the Asia/Shanghai (UTC+8)
    # calendar day. A value of 0 disables the corresponding check.
    # PER_USER default 10 keeps a normal user comfortably inside the monthly
    # budget (see artifacts/rd_daily_limit_report.md) while still bounding
    # abuse with the 20 initial credits.
    DAILY_TASK_LIMIT_PER_USER: int = 10
    # TOTAL is a whole-site last-resort guard; 0 means "no site-wide cap", so
    # small deployments are unaffected until an operator sets a real number.
    DAILY_TASK_LIMIT_TOTAL: int = 0

    # CORS
    CORS_ORIGINS: str = "*"

    # Development mode
    MOCK_MODE: bool = False  # Set to True to bypass Supabase and use in-memory storage

    # SMS verification codes. No SMS provider is wired up yet, so a fixed
    # development code can be enabled explicitly. It must stay disabled in any
    # environment that accepts real users: when disabled, the fixed code is
    # rejected and no code is echoed back in an API response.
    DEV_SMS_CODE_ENABLED: bool = False
    DEV_SMS_FIXED_CODE: str = "123456"

    class Config:
        env_file = ".env"
        case_sensitive = True
        # The runtime environment carries platform-managed variables (preview
        # host, project resources, tooling) that this app does not declare.
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()


settings = get_settings()
