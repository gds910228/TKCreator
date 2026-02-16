"""
Credits management router
"""
from fastapi import APIRouter, Depends

from app.schemas.user import CreditInfoResponse, CreditTransactionListResponse
from app.services import credit_service
from app.core.security import get_current_user

router = APIRouter()


@router.get("", response_model=CreditInfoResponse, summary="Get credit balance")
async def get_credits(current_user: dict = Depends(get_current_user)):
    """Get current user's credit balance and info"""
    credits = await credit_service.get_credits(current_user["id"])
    return CreditInfoResponse(**credits)


@router.get("/transactions", response_model=CreditTransactionListResponse, summary="Get transactions")
async def get_transactions(
    page: int = 1,
    limit: int = 20,
    current_user: dict = Depends(get_current_user)
):
    """Get credit transaction history"""
    result = await credit_service.get_transactions(
        user_id=current_user["id"],
        page=page,
        limit=limit
    )
    return CreditTransactionListResponse(**result)
