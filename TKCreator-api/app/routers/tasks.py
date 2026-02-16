"""
Task management router
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import Optional

from app.schemas.user import (
    CreateVideoTaskRequest,
    VideoTaskResponse,
    TaskListResponse,
    TaskStatusResponse,
)
from app.services import task_service, credit_service
from app.core.security import get_current_user
from app.core.exceptions import InsufficientCreditsException, TaskNotFoundException

router = APIRouter()


# Credits cost mapping per model
CREDITS_COST = {
    "sora2_official": {"4": 10, "8": 18, "12": 25, "25": 35},
    "sora2_channel": {"4": 8, "8": 15, "12": 20, "25": 30},
    "veo3_fast": {"4": 5, "8": 10, "12": 15, "25": 20},
    "veo3_frames": {"4": 6, "8": 12, "12": 18, "25": 24},
    "nano_banana_pro": {"default": 2},  # For image generation
}


def calculate_credits_cost(task_type: str, model: str, duration: int, quantity: int) -> int:
    """Calculate credits cost for a task"""
    if task_type == "image_model":
        return CREDITS_COST["nano_banana_pro"]["default"] * quantity

    duration_key = str(duration)
    if model in CREDITS_COST and duration_key in CREDITS_COST[model]:
        base_cost = CREDITS_COST[model][duration_key]
    else:
        base_cost = 10  # Default cost

    return base_cost * quantity


@router.post("", response_model=VideoTaskResponse, summary="Create video generation task")
async def create_task(
    request: CreateVideoTaskRequest,
    current_user: dict = Depends(get_current_user)
):
    """Create a new video/image generation task"""
    user_id = current_user["id"]

    # Calculate credits cost
    duration = request.input_params.duration or 12
    quantity = request.input_params.quantity or 1
    credits_cost = calculate_credits_cost(
        request.task_type.value,
        request.model.value,
        duration,
        quantity
    )

    # Check if user has enough credits
    has_balance = await credit_service.check_balance(user_id, credits_cost)
    if not has_balance:
        raise InsufficientCreditsException(
            required=credits_cost,
            available=await credit_service.get_balance(user_id)
        )

    # Create task
    task = await task_service.create_task(
        user_id=user_id,
        task_type=request.task_type.value,
        model=request.model.value,
        input_params=request.input_params.model_dump(),
        credits_cost=credits_cost
    )

    return VideoTaskResponse(**task)


@router.get("", response_model=TaskListResponse, summary="Get task list")
async def get_tasks(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get list of user's tasks"""
    result = await task_service.get_user_tasks(
        user_id=current_user["id"],
        page=page,
        limit=limit,
        status=status,
        task_type=task_type
    )
    return TaskListResponse(**result)


@router.get("/{task_id}", response_model=VideoTaskResponse, summary="Get task details")
async def get_task(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get details of a specific task"""
    task = await task_service.get_task(task_id, current_user["id"])
    if not task:
        raise TaskNotFoundException(task_id)
    return VideoTaskResponse(**task)


@router.get("/{task_id}/status", response_model=TaskStatusResponse, summary="Get task status")
async def get_task_status(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get current status of a task (for polling)"""
    task = await task_service.get_task(task_id, current_user["id"])
    if not task:
        raise TaskNotFoundException(task_id)

    return TaskStatusResponse(
        id=task["id"],
        status=task["status"],
        progress=task["progress"],
        output_urls=task.get("output_urls"),
        error_message=task.get("error_message")
    )


@router.delete("/{task_id}", summary="Cancel/delete task")
async def cancel_task(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Cancel a pending or processing task"""
    task = await task_service.get_task(task_id, current_user["id"])
    if not task:
        raise TaskNotFoundException(task_id)

    if task["status"] in ["completed", "failed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel task with status: {task['status']}"
        )

    await task_service.cancel_task(task_id)
    return {"success": True, "message": "Task cancelled"}
