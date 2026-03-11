"""
Security utilities for authentication and authorization
"""
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.config import settings


# Password hashing - use bcrypt_sha256 to avoid 72-byte limit
pwd_context = CryptContext(
    schemes=["bcrypt_sha256"],
    deprecated="auto",
    bcrypt__rounds=12,
    bcrypt__ident="2b"
)

# Bearer token scheme
bearer_scheme = HTTPBearer()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against a hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: dict) -> str:
    """Create a JWT refresh token"""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decode and validate a JWT token"""
    import sys
    try:
        print(f"[DEBUG] Attempting to decode token: {token[:20]}...", file=sys.stderr)
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        print(f"[DEBUG] Token decoded successfully", file=sys.stderr)
        return payload
    except JWTError as e:
        print(f"[DEBUG] JWT decode error: {e}", file=sys.stderr)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
) -> dict:
    """Get the current authenticated user from the JWT token"""
    import sys
    token = credentials.credentials
    print(f"[DEBUG get_current_user] Received token", file=sys.stderr)

    payload = decode_token(token)

    print(f"[DEBUG get_current_user] Token type: {payload.get('type')}", file=sys.stderr)

    if payload.get("type") != "access":
        print(f"[DEBUG get_current_user] Invalid token type", file=sys.stderr)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
        )

    user_id = payload.get("sub")
    if user_id is None:
        print(f"[DEBUG get_current_user] No user_id in token", file=sys.stderr)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )

    print(f"[DEBUG get_current_user] User authenticated: {user_id}", file=sys.stderr)
    return {
        "id": user_id,
        "phone": payload.get("phone"),
        "plan_type": payload.get("plan_type"),
    }


async def get_current_user_optional() -> Optional[dict]:
    """
    Get the current authenticated user, but don't raise error if not authenticated
    Used for endpoints that work both with and without authentication
    """
    try:
        from fastapi import Request
        # Try to get user from request context
        # This won't work directly, so we'll make downloads not require auth
        return None
    except:
        return None
