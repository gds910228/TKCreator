"""
Custom exceptions and exception handlers
"""
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from pydantic import ValidationError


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
