"""
Credit service - handles credit balance and transactions
"""
from typing import Optional, List
from datetime import datetime, timedelta

from supabase import create_client, Client

from app.config import settings


# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)


async def get_credits(user_id: str) -> dict:
    """Get user's credit information"""
    response = supabase.table("credits").select("*").eq("user_id", user_id).execute()

    if response.data:
        return response.data[0]

    # Create credits record if not exists
    # Calculate expiration date using Python datetime
    expires_at = datetime.now() + timedelta(days=settings.CREDITS_EXPIRE_DAYS)

    create_response = supabase.table("credits").insert({
        "user_id": user_id,
        "balance": settings.INITIAL_CREDITS,
        "total_earned": settings.INITIAL_CREDITS,
        "expires_at": expires_at.isoformat()
    }).execute()

    return create_response.data[0]


async def get_balance(user_id: str) -> int:
    """Get user's current credit balance"""
    credits = await get_credits(user_id)
    return credits["balance"]


async def check_balance(user_id: str, required_amount: int) -> bool:
    """Check if user has enough credits"""
    balance = await get_balance(user_id)
    return balance >= required_amount


async def get_transactions(
    user_id: str,
    page: int = 1,
    limit: int = 20
) -> dict:
    """Get user's credit transaction history"""
    offset = (page - 1) * limit

    response = supabase.table("credit_transactions").select("*", count="exact").eq("user_id", user_id).order("created_at", desc=True).range(offset, offset + limit - 1).execute()

    return {
        "data": response.data,
        "total": response.count,
        "page": page,
        "limit": limit
    }


async def add_credits(
    user_id: str,
    amount: int,
    transaction_type: str,
    description: Optional[str] = None,
    order_id: Optional[str] = None
) -> bool:
    """Add credits to user's account"""
    response = supabase.rpc(
        "add_credits",
        {
            "p_user_id": user_id,
            "p_amount": amount,
            "p_type": transaction_type,
            "p_order_id": order_id,
            "p_description": description
        }
    ).execute()

    return response.data


async def deduct_credits(
    user_id: str,
    amount: int,
    task_id: Optional[str] = None,
    description: Optional[str] = None
) -> bool:
    """Deduct credits from user's account"""
    response = supabase.rpc(
        "deduct_credits",
        {
            "p_user_id": user_id,
            "p_amount": amount,
            "p_task_id": task_id,
            "p_description": description
        }
    ).execute()

    return response.data
