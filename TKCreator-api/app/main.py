"""
TKCreator API - Main Application
"""
import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse
from contextlib import asynccontextmanager
from pathlib import Path

from app.config import settings
from app.core.security import get_current_user
from app.routers import auth, users, tasks, assets, credits, digital_humans, tiktok, downloads
from app.core.exceptions import setup_exception_handlers


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    # Startup
    print(f"{settings.APP_NAME} v{settings.APP_VERSION} starting...")

    # Ensure uploads directory exists
    uploads_dir = Path(__file__).parent.parent / "public" / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    print(f"Uploads directory: {uploads_dir}")

    yield

    # Shutdown
    print(f"{settings.APP_NAME} shutting down...")


# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered TikTok UGC video generation platform API",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# CORS middleware
# The browser normally reaches the API through the front-end proxy on the same
# origin, but direct calls from the platform preview host must also work. Only
# explicitly listed origins are allowed: the project's own preview host, plus
# operator-configured origins. Anything else stays rejected.
def allowed_origins() -> list:
    origins = []

    def add(origin: str) -> None:
        origin = (origin or "").strip().rstrip("/")
        # "*" cannot be combined with credentials, so it is never expanded.
        if origin and origin != "*":
            origins.append(origin)

    for value in (settings.CORS_ORIGINS or "").split(","):
        add(value)
    for value in (os.environ.get("PUBLIC_APP_ORIGINS") or "").split(","):
        add(value)

    add("http://localhost:3000")
    add("http://127.0.0.1:3000")
    add("http://localhost:8010")

    project_id = os.environ.get("VAKA_PROJECT_ID") or os.environ.get("BUILDER_PROJECT_ID")
    if project_id:
        add(f"https://{project_id}.ark-builder-app.aisearch.cn-beijing.volces.com")

    return list(dict.fromkeys(origins))


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_credentials=True,  # Allow credentials (cookies)
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Setup exception handlers
setup_exception_handlers(app)

# Mount static files for uploads
uploads_dir = Path(__file__).parent.parent / "public" / "uploads"
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# Include routers
app.include_router(auth.router, prefix=f"{settings.API_PREFIX}/auth", tags=["Authentication"])
app.include_router(users.router, prefix=f"{settings.API_PREFIX}/users", tags=["Users"])
app.include_router(tasks.router, prefix=f"{settings.API_PREFIX}/tasks", tags=["Tasks"])
app.include_router(assets.router, prefix=f"{settings.API_PREFIX}/assets", tags=["Assets"])
app.include_router(credits.router, prefix=f"{settings.API_PREFIX}/credits", tags=["Credits"])
app.include_router(digital_humans.router, prefix=f"{settings.API_PREFIX}/digital-humans", tags=["Digital Humans"])
app.include_router(tiktok.router, prefix=f"{settings.API_PREFIX}/tiktok", tags=["TikTok"])
app.include_router(downloads.router, prefix=f"{settings.API_PREFIX}/downloads", tags=["Downloads"])


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


@app.get(f"{settings.API_PREFIX}/generation/config")
async def generation_config(current_user: dict = Depends(get_current_user)):
    """Generation capabilities the front-end needs (never exposes credentials)."""
    from app.services.providers.durations import supported_durations
    from app.services.providers.registry import SUPPORTED_CHANNELS
    from app.services.task_service import (
        DEFAULT_VIDEO_COST,
        IMAGE_MODEL_COSTS,
        VIDEO_MODEL_COSTS,
    )

    ark_video_model = settings.ARK_VIDEO_MODEL or "doubao-seedance-2-0-mini-260615"
    ark_image_model = settings.ARK_IMAGE_MODEL or "doubao-seedream-5-0-pro-260628"

    rabbit_video_models = ["sora-2", "sora-2-pro", "sora-2-4s", "sora-2-8s", "sora-2-12s"]
    rabbit_image_models = [
        "nano-banana",
        "nano-banana-pro",
        "nano-banana-pro-2k",
        "nano-banana-pro-4k",
        "flux-kontext-pro",
        "flux-kontext-max",
        "bfl-flux-2-pro",
        "bfl-flux-2-max",
        "bfl-flux-2-flex",
    ]

    return {
        "channels": list(SUPPORTED_CHANNELS),
        "default_channel": settings.GENERATION_DEFAULT_CHANNEL or "rabbit",
        "watermark_default": bool(settings.GENERATION_WATERMARK),
        "video_modes": ["first_frame", "first_last", "reference_images"],
        "durations": {ark_video_model: list(supported_durations(ark_video_model))},
        "video_models": {
            "rabbit": rabbit_video_models,
            "ark": [ark_video_model],
        },
        "image_models": {
            "rabbit": rabbit_image_models,
            "ark": [ark_image_model],
        },
        "video_credits_cost": DEFAULT_VIDEO_COST,
        "video_model_costs": VIDEO_MODEL_COSTS,
        "image_model_costs": IMAGE_MODEL_COSTS,
        # Read-only daily limits so the front-end can explain the quota (0 = no limit).
        "daily_task_limit_per_user": int(settings.DAILY_TASK_LIMIT_PER_USER or 0),
        "daily_task_limit_total": int(settings.DAILY_TASK_LIMIT_TOTAL or 0),
    }
