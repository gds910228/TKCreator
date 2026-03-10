"""
Custom exceptions and exception handlers
"""
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from pydantic import ValidationError
import httpx
import json


class AppException(Exception):
    """Base application exception"""
    def __init__(self, status_code: int, detail: str, error_code: str = None):
        self.status_code = status_code
        self.detail = detail
        self.error_code = error_code or "UNKNOWN_ERROR"


class InsufficientCreditsException(AppException):
    """Raised when user has insufficient credits"""
    def __init__(self, required: int, available: int):
        super().__init__(
            status_code=402,
            detail=f"Insufficient credits: required {required}, available {available}",
            error_code="INSUFFICIENT_CREDITS"
        )
        self.required = required
        self.available = available


class TaskNotFoundException(AppException):
    """Raised when a task is not found"""
    def __init__(self, task_id: str):
        super().__init__(
            status_code=404,
            detail=f"Task not found: {task_id}",
            error_code="TASK_NOT_FOUND"
        )


class UserNotFoundException(AppException):
    """Raised when a user is not found"""
    def __init__(self, user_id: str = None, phone: str = None):
        identifier = user_id or phone
        super().__init__(
            status_code=404,
            detail=f"User not found: {identifier}",
            error_code="USER_NOT_FOUND"
        )


class InvalidVerificationCodeException(AppException):
    """Raised when verification code is invalid"""
    def __init__(self):
        super().__init__(
            status_code=400,
            detail="Invalid or expired verification code",
            error_code="INVALID_VERIFICATION_CODE"
        )


class DuplicatePhoneException(AppException):
    """Raised when phone number already exists"""
    def __init__(self, phone: str):
        super().__init__(
            status_code=409,
            detail=f"Phone number already registered: {phone}",
            error_code="DUPLICATE_PHONE"
        )


class TiktokNotConnectedException(AppException):
    """Raised when TikTok account is not connected"""
    def __init__(self, account_id: str = None):
        detail = "TikTok account not connected"
        if account_id:
            detail = f"TikTok account not connected: {account_id}"
        super().__init__(
            status_code=404,
            detail=detail,
            error_code="TIKTOK_NOT_CONNECTED"
        )


class AIServiceException(AppException):
    """Raised when AI service returns an error"""
    def __init__(self, detail: str, error_code: str = "AI_SERVICE_ERROR", status_code: int = 500):
        super().__init__(
            status_code=status_code,
            detail=detail,
            error_code=error_code
        )


def handle_ai_service_error(error: Exception) -> AIServiceException:
    """
    Convert AI service errors to user-friendly exceptions

    Args:
        error: The original exception (usually httpx.HTTPStatusError)

    Returns:
        AIServiceException with user-friendly message
    """
    # Handle httpx HTTP errors
    if isinstance(error, httpx.HTTPStatusError):
        http_status = error.response.status_code

        try:
            # Try to parse error response from AI service
            error_data = error.response.json()
            ai_message = error_data.get("message", "")

            # Extract inner error message if present
            if "data" in error_data and "error" in error_data["data"]:
                ai_message = error_data["data"]["error"].get("message", ai_message)

        except:
            ai_message = ""

        # Map AI service status codes to user-friendly messages and HTTP status codes
        error_mapping = {
            400: {"message": "请求参数有误，请检查输入内容", "status": 400},
            401: {"message": "API认证失败，请检查配置", "status": 401},
            402: {"message": "余额不足，请充值后重试", "status": 402},
            429: {
                "message": get_429_error_message(ai_message) + " 您可以稍等几分钟后重试，或切换到其他模型。",
                "status": 429
            },
            500: {"message": "AI服务暂时不可用，请稍后重试", "status": 503},
            502: {"message": "AI服务网关错误，请稍后重试", "status": 503},
            503: {"message": "AI服务暂时不可用，请稍后重试", "status": 503},
            504: {"message": "请求超时，请稍后重试", "status": 504},
        }

        mapped = error_mapping.get(
            http_status,
            {"message": f"AI服务错误（{http_status}），请稍后重试", "status": 502}
        )

        return AIServiceException(
            detail=mapped["message"],
            error_code=f"AI_SERVICE_ERROR_{http_status}",
            status_code=mapped["status"]
        )

    # Handle timeout errors
    elif isinstance(error, httpx.TimeoutException):
        return AIServiceException(
            detail="请求超时，请稍后重试",
            error_code="AI_SERVICE_TIMEOUT",
            status_code=504
        )

    # Handle network errors
    elif isinstance(error, httpx.NetworkError):
        return AIServiceException(
            detail="网络连接失败，请检查网络设置",
            error_code="AI_SERVICE_NETWORK_ERROR",
            status_code=503
        )

    # Default error
    else:
        logger = __import__("logging").getLogger(__name__)
        logger.error(f"Unexpected AI service error: {type(error).__name__}: {str(error)}")
        return AIServiceException(
            detail="视频生成失败，请稍后重试",
            error_code="AI_SERVICE_UNKNOWN_ERROR",
            status_code=500
        )


def get_429_error_message(ai_message: str) -> str:
    """
    Extract user-friendly message from 429 error response

    Args:
        ai_message: Error message from AI service

    Returns:
        User-friendly error message
    """
    # Common 429 error patterns
    if "负载" in ai_message or "饱和" in ai_message:
        return "当前使用人数较多，服务器负载较高"
    elif "频率" in ai_message or "请求过于" in ai_message:
        return "请求过于频繁，请稍后再试"
    elif "余额" in ai_message or "quota" in ai_message.lower():
        return "账户余额不足，请充值后重试"
    else:
        return "当前服务繁忙，请稍后再试"


def setup_exception_handlers(app: FastAPI):
    """Setup global exception handlers"""

    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": exc.error_code,
                    "message": exc.detail,
                }
            }
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": "HTTP_ERROR",
                    "message": exc.detail,
                }
            }
        )

    @app.exception_handler(ValidationError)
    async def validation_exception_handler(request: Request, exc: ValidationError):
        return JSONResponse(
            status_code=422,
            content={
                "success": False,
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Validation failed",
                    "details": exc.errors(),
                }
            }
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        # Log the actual error
        print(f"Unhandled exception: {type(exc).__name__}: {str(exc)}")

        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An internal server error occurred",
                }
            }
        )
