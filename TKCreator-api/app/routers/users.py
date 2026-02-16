"""
User management router
"""
from fastapi import APIRouter, Depends

from app.schemas.user import (
    UserResponse,
    UserUpdateRequest,
    CreditInfoResponse,
    CreditTransactionListResponse,
)
from app.services import user_service, credit_service
from app.core.security import get_current_user

router = APIRouter()


@router.get("/me", response_model=UserResponse, summary="Get current user profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    """Get current user profile information"""
    user = await user_service.get_user(current_user["id"])
    return UserResponse(**user)


@router.put("/me", response_model=UserResponse, summary="Update user profile")
async def update_profile(
    request: UserUpdateRequest,
    current_user: dict = Depends(get_current_user)
):
    """Update current user profile"""
    user = await user_service.update_user(
        user_id=current_user["id"],
        **request.model_dump(exclude_unset=True)
    )
    return UserResponse(**user)


@router.get("/me/credits", response_model=CreditInfoResponse, summary="Get credit info")
async def get_credits(current_user: dict = Depends(get_current_user)):
    """Get current user's credit information"""
    credits = await credit_service.get_credits(current_user["id"])
    return CreditInfoResponse(**credits)


@router.get("/me/credits/transactions", response_model=CreditTransactionListResponse, summary="Get credit transactions")
async def get_credit_transactions(
    page: int = 1,
    limit: int = 20,
    current_user: dict = Depends(get_current_user)
):
    """Get current user's credit transaction history"""
    result = await credit_service.get_transactions(
        user_id=current_user["id"],
        page=page,
        limit=limit
    )
    return CreditTransactionListResponse(**result)
