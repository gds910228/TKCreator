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
    ChangePasswordRequest,
    SendResetCodeRequest,
    VerifyResetCodeRequest,
    ResetPasswordRequest,
    TokenResponse,
    RefreshTokenRequest,
    UserResponse,
    SuccessResponse,
)
from app.services import auth_service
from app.core.security import get_current_user, create_access_token, create_refresh_token

router = APIRouter()


@router.post("/send-code", summary="Send verification code")
async def send_verification_code(request: SendCodeRequest):
    """Send SMS verification code to phone number"""
    await auth_service.send_sms_code(request.phone)
    response = {"success": True, "message": "Verification code sent"}
    if settings.DEV_SMS_CODE_ENABLED:
        response["dev_code"] = settings.DEV_SMS_FIXED_CODE
    return response


@router.post("/register", response_model=TokenResponse, summary="Register new user")
async def register(request: RegisterRequest):
    """Register a new user with phone and verification code"""
    # Verify code
    is_valid = await auth_service.verify_code(request.phone, request.code)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="验证码无效或已过期"
        )

    # Create user
    try:
        user = await auth_service.create_user(
            phone=request.phone,
            password=request.password
        )
    except ValueError as e:
        # Handle business logic errors (e.g., user already exists)
        import sys
        error_detail = str(e)
        print(f"[DEBUG] Registration error: {error_detail}", file=sys.stderr)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_detail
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
            detail="验证码无效或已过期"
        )

    # Get or create user
    user = await auth_service.get_user_by_phone(request.phone)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在，请先注册"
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
            detail="手机号或密码错误，请检查后重试"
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


@router.post("/change-password", response_model=SuccessResponse, summary="Change password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Change user password

    Requirements:
    - Current password must be correct
    - New password must be at least 6 characters
    - New password must contain both letters and numbers
    """
    import sys
    print(f"[DEBUG] Change password request from user: {current_user.get('id')}")
    print(f"[DEBUG] Request data: current_password length={len(request.current_password)}, new_password length={len(request.new_password)}", file=sys.stderr)

    try:
        result = await auth_service.change_password(
            user_id=current_user["id"],
            current_password=request.current_password,
            new_password=request.new_password
        )
        print(f"[DEBUG] Password changed successfully")
        return SuccessResponse(success=True, message="密码修改成功")
    except ValueError as e:
        print(f"[DEBUG] ValueError: {str(e)}", file=sys.stderr)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        print(f"[DEBUG] Exception: {type(e).__name__}: {str(e)}", file=sys.stderr)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="修改密码失败，请稍后重试"
        )


@router.post("/reset-password/send-code", summary="Send password reset code")
async def send_reset_code(request: SendResetCodeRequest):
    """
    Send SMS verification code for password reset

    This endpoint sends a verification code to the user's phone number
    to authorize password reset.
    """
    try:
        await auth_service.send_sms_code(request.phone)
        response = {"success": True, "message": "验证码已发送"}
        if settings.DEV_SMS_CODE_ENABLED:
            response["dev_code"] = settings.DEV_SMS_FIXED_CODE
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="发送验证码失败"
        )


@router.post("/reset-password/verify", summary="Verify reset code")
async def verify_reset_code(request: VerifyResetCodeRequest):
    """
    Verify the reset code before allowing password change

    This endpoint checks if the verification code is valid before
    proceeding to password reset.
    """
    is_valid = await auth_service.verify_code(request.phone, request.code)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="验证码无效或已过期"
        )

    return {"success": True, "message": "验证码验证通过"}


@router.post("/reset-password", response_model=SuccessResponse, summary="Reset password")
async def reset_password(request: ResetPasswordRequest):
    """
    Reset user password with verification code

    Requirements:
    - Valid verification code
    - New password must be at least 6 characters
    - New password must contain both letters and numbers
    """
    # Verify code first
    is_valid = await auth_service.verify_code(request.phone, request.code)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="验证码无效或已过期"
        )

    # Check if user exists
    user = await auth_service.get_user_by_phone(request.phone)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )

    # Reset password
    try:
        await auth_service.reset_password(user["id"], request.new_password)
        return SuccessResponse(success=True, message="密码重置成功，请使用新密码登录")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="重置密码失败，请稍后重试"
        )
