"""
TKCreator API - Main Application
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse
from contextlib import asynccontextmanager
from pathlib import Path

from app.config import settings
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
# Allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8010", "http://127.0.0.1:3000"],  # Specific origins when using credentials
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
