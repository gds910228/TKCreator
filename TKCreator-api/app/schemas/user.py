"""
Pydantic schemas for API request/response validation
"""
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ============================================
# Enums
# ============================================

class TaskType(str, Enum):
    ONE_CLICK = "one_click"
    VIRAL_CLONE = "viral_clone"
    VIDEO_MODEL = "video_model"
    IMAGE_MODEL = "image_model"


class TaskStatus(str, Enum):
    PENDING = "pending"
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class AIModel(str, Enum):
    SORA2_OFFICIAL = "sora2_official"
    SORA2_CHANNEL = "sora2_channel"
    VEO3_FAST = "veo3_fast"
    VEO3_FRAMES = "veo3_frames"
    NANO_BANANA_PRO = "nano_banana_pro"


class AssetType(str, Enum):
    IMAGE = "image"
    VIDEO = "video"
    AUDIO = "audio"
    DOCUMENT = "document"


# ============================================
# Auth Schemas
# ============================================

class SendCodeRequest(BaseModel):
    phone: str = Field(..., description="Phone number with country code", example="+8613800138000")

    @field_validator('phone')
    @classmethod
    def validate_phone(cls, v):
        if not v.startswith('+'):
            raise ValueError('Phone number must include country code (e.g., +86)')
        return v


class LoginRequest(BaseModel):
    phone: str
    code: str = Field(..., min_length=4, max_length=6)


class LoginPasswordRequest(BaseModel):
    phone: str
    password: str = Field(..., min_length=6)


class RegisterRequest(BaseModel):
    phone: str
    code: str = Field(..., min_length=4, max_length=6)
    password: str = Field(..., min_length=6)

    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        # Password must be at least 6 characters
        if len(v) < 6:
            raise ValueError('密码长度不能少于6位')

        # Password must contain both letters and numbers
        has_letter = any(c.isalpha() for c in v)
        has_number = any(c.isdigit() for c in v)

        if not (has_letter and has_number):
            raise ValueError('密码必须包含字母和数字')

        return v


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=6, description="Current password")
    new_password: str = Field(..., min_length=6, description="New password (must be 6+ characters with letters and numbers)")

    @field_validator('new_password')
    @classmethod
    def validate_password(cls, v):
        # Password must be at least 6 characters
        if len(v) < 6:
            raise ValueError('密码长度不能少于6位')

        # Password must contain both letters and numbers
        has_letter = any(c.isalpha() for c in v)
        has_number = any(c.isdigit() for c in v)

        if not (has_letter and has_number):
            raise ValueError('密码必须包含字母和数字')

        return v


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshTokenRequest(BaseModel):
    refresh_token: str


# ============================================
# User Schemas
# ============================================

class UserResponse(BaseModel):
    id: str
    phone: str
    email: Optional[str] = None
    username: Optional[str] = None
    avatar_url: Optional[str] = None
    plan_type: str
    is_verified: bool
    created_at: datetime
    credits: Optional[int] = None

    class Config:
        from_attributes = True


class UserUpdateRequest(BaseModel):
    username: Optional[str] = Field(None, max_length=50)
    avatar_url: Optional[str] = None


class CreditInfoResponse(BaseModel):
    balance: int
    total_earned: int
    total_used: int
    expires_at: Optional[datetime] = None


class CreditTransactionResponse(BaseModel):
    id: str
    amount: int
    balance_after: int
    type: str
    description: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class CreditTransactionListResponse(BaseModel):
    data: List[CreditTransactionResponse]
    total: int
    page: int
    limit: int


# ============================================
# Task Schemas
# ============================================

class VideoTaskInputParams(BaseModel):
    prompt: Optional[str] = Field(None, max_length=2000)
    product_image_url: Optional[str] = None
    product_name: Optional[str] = Field(None, max_length=200)
    product_description: Optional[str] = Field(None, max_length=2000)
    reference_video_url: Optional[str] = None
    digital_human_id: Optional[str] = None
    language: str = Field(default="en", pattern="^[a-z]{2}$")
    aspect_ratio: str = Field(default="9:16", pattern="^[0-9]+:[0-9]+$")
    duration: int = Field(default=12, ge=4, le=25)
    resolution: str = Field(default="1080p")
    quantity: int = Field(default=1, ge=1, le=10)


class CreateVideoTaskRequest(BaseModel):
    task_type: TaskType
    model: AIModel
    input_params: VideoTaskInputParams


class VideoTaskResponse(BaseModel):
    id: str
    user_id: str
    task_type: TaskType
    model: AIModel
    status: TaskStatus
    input_params: dict
    output_urls: Optional[List[str]] = None
    thumbnail_urls: Optional[List[str]] = None
    credits_cost: int
    progress: int
    error_message: Optional[str] = None
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TaskListResponse(BaseModel):
    data: List[VideoTaskResponse]
    total: int
    page: int
    limit: int


class TaskStatusResponse(BaseModel):
    id: str
    status: TaskStatus
    progress: int
    output_urls: Optional[List[str]] = None
    error_message: Optional[str] = None


# ============================================
# Asset Schemas
# ============================================

class AssetResponse(BaseModel):
    id: str
    user_id: str
    type: AssetType
    name: Optional[str] = None
    file_url: str
    thumbnail_url: Optional[str] = None
    file_size: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None
    duration: Optional[float] = None
    is_public: bool
    created_at: datetime

    class Config:
        from_attributes = True


class AssetListResponse(BaseModel):
    data: List[AssetResponse]
    total: int
    page: int
    limit: int


class UploadUrlResponse(BaseModel):
    upload_url: str
    asset_id: str
    expires_at: datetime


# ============================================
# Digital Human Schemas
# ============================================

class CreateDigitalHumanRequest(BaseModel):
    name: str = Field(..., max_length=100)
    type: str = Field(..., pattern="^(advanced|sora2|veo3)$")
    avatar_url: Optional[str] = None
    voice_id: Optional[str] = None
    voice_settings: Optional[dict] = None
    appearance_settings: Optional[dict] = None
    is_public: bool = False


class DigitalHumanResponse(BaseModel):
    id: str
    user_id: str
    name: str
    type: str
    avatar_url: Optional[str] = None
    voice_id: Optional[str] = None
    status: str
    is_public: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================
# Common Schemas
# ============================================

class SuccessResponse(BaseModel):
    success: bool = True
    message: Optional[str] = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: dict


# ============================================
# Password Reset Schemas
# ============================================

class SendResetCodeRequest(BaseModel):
    phone: str = Field(..., description="Phone number with country code")


class VerifyResetCodeRequest(BaseModel):
    phone: str = Field(..., description="Phone number with country code")
    code: str = Field(..., min_length=4, max_length=6, description="Verification code")


class ResetPasswordRequest(BaseModel):
    phone: str = Field(..., description="Phone number with country code")
    code: str = Field(..., min_length=4, max_length=6, description="Verification code")
    new_password: str = Field(..., min_length=6, description="New password (must be 6+ characters with letters and numbers)")

    @field_validator('new_password')
    @classmethod
    def validate_password(cls, v):
        # Password must be at least 6 characters
        if len(v) < 6:
            raise ValueError('密码长度不能少于6位')

        # Password must contain both letters and numbers
        has_letter = any(c.isalpha() for c in v)
        has_number = any(c.isdigit() for c in v)

        if not (has_letter and has_number):
            raise ValueError('密码必须包含字母和数字')

        return v
