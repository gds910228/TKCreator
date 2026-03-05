"""
Authentication router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from datetime import timedelta

from app.config import settings
from app.schemas.user import (
    SendCodeRequest,
    LoginRequest,
    LoginPasswordRequest,
    RegisterRequest,
    TokenResponse,
    RefreshTokenRequest,
    UserResponse,
)
from app.services import auth_service
from app.core.security import get_current_user, create_access_token, create_refresh_token

router = APIRouter()


@router.post("/send-code", summary="Send verification code")
async def send_verification_code(request: SendCodeRequest):
    """Send SMS verification code to phone number"""
    await auth_service.send_sms_code(request.phone)
    # DEV MODE: Return the mock code directly for development
    return {"success": True, "message": "Verification code sent", "dev_code": "123456"}


@router.post("/register", response_model=TokenResponse, summary="Register new user")
async def register(request: RegisterRequest):
    """Register a new user with phone and verification code"""
    # Verify code
    is_valid = await auth_service.verify_code(request.phone, request.code)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code"
        )

    # Create user
    user = await auth_service.create_user(
        phone=request.phone,
        password=request.password
    )

    # Generate tokens
    access_token = create_access_token(
        data={"sub": user["id"], "phone": user["phone"], "plan_type": user["plan_type"]}
    )
    refresh_token = create_refresh_token(
        data={"sub": user["id"], "phone": user["phone"]}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


@router.post("/login", response_model=TokenResponse, summary="Login with verification code")
async def login_with_code(request: LoginRequest):
    """Login using phone number and verification code"""
    # Verify code
    is_valid = await auth_service.verify_code(request.phone, request.code)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid verification code"
        )

    # Get or create user
    user = await auth_service.get_user_by_phone(request.phone)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found. Please register first."
        )

    # Generate tokens
    access_token = create_access_token(
        data={"sub": user["id"], "phone": user["phone"], "plan_type": user["plan_type"]}
    )
    refresh_token = create_refresh_token(
        data={"sub": user["id"], "phone": user["phone"]}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


@router.post("/login-password", response_model=TokenResponse, summary="Login with password")
async def login_with_password(request: LoginPasswordRequest):
    """Login using phone number and password"""
    user = await auth_service.authenticate_user(request.phone, request.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone number or password"
        )

    # Generate tokens
    access_token = create_access_token(
        data={"sub": user["id"], "phone": user["phone"], "plan_type": user["plan_type"]}
    )
    refresh_token = create_refresh_token(
        data={"sub": user["id"], "phone": user["phone"]}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


@router.post("/refresh", response_model=TokenResponse, summary="Refresh access token")
async def refresh_token(request: RefreshTokenRequest):
    """Refresh access token using refresh token"""
    from app.core.security import decode_token

    payload = decode_token(request.refresh_token)

    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type"
        )

    user_id = payload.get("sub")
    phone = payload.get("phone")

    # Get user to ensure they still exist and are active
    user = await auth_service.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )

    # Generate new tokens
    access_token = create_access_token(
        data={"sub": user["id"], "phone": user["phone"], "plan_type": user["plan_type"]}
    )
    refresh_token = create_refresh_token(
        data={"sub": user["id"], "phone": user["phone"]}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


@router.post("/logout", summary="Logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """Logout current user (invalidate tokens client-side)"""
    # In a production system, you might want to blacklist the token
    return {"success": True, "message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse, summary="Get current user")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user information"""
    user = await auth_service.get_user_by_id(current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return UserResponse(**user)
