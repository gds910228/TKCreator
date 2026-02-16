"""
TikTok integration router
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import Optional
from datetime import datetime, timedelta

from app.config import settings
from app.core.security import get_current_user
from app.core.exceptions import TiktokNotConnectedException

router = APIRouter(prefix="/tiktok", tags=["tiktok"])

# In-memory storage for TikTok accounts (use database in production)
_tiktok_accounts: dict = {}

# Mock access tokens
_access_tokens: dict = {}


@router.get("/auth-url", summary="Get TikTok OAuth URL")
async def get_tiktok_auth_url():
    """Get TikTok OAuth authorization URL"""
    # In production, generate real OAuth URL with TikTok
    auth_url = "https://www.tiktok.com/auth/authorize?" + \
               f"client_key={settings.TIKTOK_CLIENT_KEY}&" + \
               "scope=user.info.basic,video.publish,video.upload&" + \
               f"redirect_uri={settings.TIKTOK_REDIRECT_URI}&" + \
               "response_type=code"
    return {"auth_url": auth_url}


@router.get("/callback", summary="TikTok OAuth callback")
async def tiktok_oauth_callback(
    code: str,
    state: Optional[str] = None
):
    """Handle TikTok OAuth callback"""
    # In production, exchange code for access token
    # This is a mock implementation
    return {"success": True, "message": "TikTok account connected"}


@router.get("/accounts", summary="Get connected TikTok accounts")
async def get_connected_accounts(
    current_user: dict = Depends(get_current_user)
):
    """Get list of connected TikTok accounts for current user"""
    user_id = current_user["id"]
    accounts = _tiktok_accounts.get(user_id, [])
    return {"data": accounts}


@router.post("/connect", summary="Connect TikTok account")
async def connect_tiktok_account(
    access_token: str,
    current_user: dict = Depends(get_current_user)
):
    """Connect a new TikTok account"""
    user_id = current_user["id"]

    # In production, validate access token with TikTok API
    # Mock: create account info
    account = {
        "id": f"tiktok_{len(_tiktok_accounts.get(user_id, [])) + 1}",
        "username": "@user_account",
        "display_name": "User Account",
        "avatar": "https://example.com/avatar.jpg",
        "followers": 0,
        "connected_at": datetime.now().isoformat(),
    }

    if user_id not in _tiktok_accounts:
        _tiktok_accounts[user_id] = []
    _tiktok_accounts[user_id].append(account)
    _access_tokens[account["id"]] = access_token

    return {"success": True, "account": account}


@router.delete("/disconnect/{account_id}", summary="Disconnect TikTok account")
async def disconnect_tiktok_account(
    account_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Disconnect a TikTok account"""
    user_id = current_user["id"]

    if user_id not in _tiktok_accounts:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No connected accounts found"
        )

    accounts = _tiktok_accounts[user_id]
    account = next((a for a in accounts if a["id"] == account_id), None)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found"
        )

    _tiktok_accounts[user_id] = [a for a in accounts if a["id"] != account_id]
    _access_tokens.pop(account_id, None)

    return {"success": True, "message": "Account disconnected"}


@router.post("/publish", summary="Publish video to TikTok")
async def publish_to_tiktok(
    account_id: str,
    video_id: str,
    description: str = "",
    privacy_level: str = "PUBLIC_TO_EVERYONE",
    allow_comments: bool = True,
    allow_duet: bool = True,
    allow_stitch: bool = True,
    schedule_time: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Publish a video to TikTok"""
    user_id = current_user["id"]

    # Check if account is connected
    accounts = _tiktok_accounts.get(user_id, [])
    account = next((a for a in accounts if a["id"] == account_id), None)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TikTok account not connected"
        )

    # Get access token
    access_token = _access_tokens.get(account_id)
    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Access token not found"
        )

    # In production:
    # 1. Get video URL from video_id
    # 2. Upload video to TikTok
    # 3. Create post with metadata

    # Mock: create publish task
    publish_task = {
        "id": f"publish_{datetime.now().timestamp()}",
        "account_id": account_id,
        "video_id": video_id,
        "description": description,
        "privacy_level": privacy_level,
        "allow_comments": allow_comments,
        "allow_duet": allow_duet,
        "allow_stitch": allow_stitch,
        "schedule_time": schedule_time,
        "status": "pending" if schedule_time else "processing",
        "created_at": datetime.now().isoformat(),
    }

    return {"success": True, "task": publish_task}


@router.get("/posts/{account_id}", summary="Get TikTok posts")
async def get_tiktok_posts(
    account_id: str,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=50),
    current_user: dict = Depends(get_current_user)
):
    """Get list of posts from connected TikTok account"""
    user_id = current_user["id"]

    # Check if account is connected
    accounts = _tiktok_accounts.get(user_id, [])
    account = next((a for a in accounts if a["id"] == account_id), None)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TikTok account not connected"
        )

    # In production, fetch from TikTok API
    # Mock: return empty list
    return {
        "data": [],
        "total": 0,
        "page": page,
        "limit": limit
    }


@router.get("/stats/{account_id}", summary="Get TikTok account stats")
async def get_tiktok_stats(
    account_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get statistics for connected TikTok account"""
    user_id = current_user["id"]

    # Check if account is connected
    accounts = _tiktok_accounts.get(user_id, [])
    account = next((a for a in accounts if a["id"] == account_id), None)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TikTok account not connected"
        )

    # In production, fetch from TikTok API
    # Mock: return account info with stats
    return {
        "account_id": account_id,
        "followers": account.get("followers", 0),
        "following": 0,
        "total_likes": 0,
        "total_videos": 0,
        "total_views": 0,
    }
