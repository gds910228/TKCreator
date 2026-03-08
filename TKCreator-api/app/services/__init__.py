"""
Services package initialization
"""
from app.services.auth_service import (
    send_sms_code,
    verify_code,
    create_user,
    get_user_by_phone,
    get_user_by_id,
    authenticate_user,
    update_user,
)
from app.services.user_service import get_user
from app.services.credit_service import (
    get_credits,
    get_balance,
    check_balance,
    get_transactions,
    add_credits,
    deduct_credits,
)
from app.services.task_service import task_service
from app.services.asset_service import (
    generate_upload_url,
    upload_file,
    get_asset,
    get_user_assets,
    delete_asset,
)
from app.services.digital_human_service import (
    create_digital_human,
    get_digital_human,
    get_digital_humans,
    delete_digital_human,
)

__all__ = [
    # Auth
    "send_sms_code",
    "verify_code",
    "create_user",
    "get_user_by_phone",
    "get_user_by_id",
    "authenticate_user",
    # User
    "get_user",
    "update_user",
    # Credits
    "get_credits",
    "get_balance",
    "check_balance",
    "get_transactions",
    "add_credits",
    "deduct_credits",
    # Tasks
    "task_service",
    # Assets
    "generate_upload_url",
    "upload_file",
    "get_asset",
    "get_user_assets",
    "delete_asset",
    # Digital Humans
    "create_digital_human",
    "get_digital_human",
    "get_digital_humans",
    "delete_digital_human",
]
