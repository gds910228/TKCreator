"""
Task service - handles video/image generation tasks
"""
from typing import Optional, List
from datetime import datetime
import uuid

from supabase import create_client, Client

from app.config import settings


# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)


async def create_task(
    user_id: str,
    task_type: str,
    model: str,
    input_params: dict,
    credits_cost: int
) -> dict:
    """Create a new generation task"""
    # Deduct credits first
    response = supabase.rpc(
        "deduct_credits",
        {
            "p_user_id": user_id,
            "p_amount": credits_cost,
            "p_description": f"Task creation: {task_type} with {model}"
        }
    ).execute()

    # Create task record
    task_data = {
        "user_id": user_id,
        "task_type": task_type,
        "model": model,
        "input_params": input_params,
        "credits_cost": credits_cost,
        "status": "pending"
    }

    response = supabase.table("video_tasks").insert(task_data).execute()
    task = response.data[0]

    # Trigger async task (via Trigger.dev or internal queue)
    await _trigger_generation_task(task["id"], task_type, model, input_params)

    return task


async def get_task(task_id: str, user_id: str) -> Optional[dict]:
    """Get task by ID"""
    response = supabase.table("video_tasks").select("*").eq("id", task_id).eq("user_id", user_id).execute()

    if response.data:
        return response.data[0]
    return None


async def get_user_tasks(
    user_id: str,
    page: int = 1,
    limit: int = 20,
    status: Optional[str] = None,
    task_type: Optional[str] = None
) -> dict:
    """Get paginated list of user's tasks"""
    offset = (page - 1) * limit

    query = supabase.table("video_tasks").select("*", count="exact").eq("user_id", user_id)

    if status:
        query = query.eq("status", status)

    if task_type:
        query = query.eq("task_type", task_type)

    response = query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()

    return {
        "data": response.data,
        "total": response.count,
        "page": page,
        "limit": limit
    }


async def update_task_status(
    task_id: str,
    status: str,
    progress: int = 0,
    output_urls: Optional[List[str]] = None,
    error_message: Optional[str] = None
) -> dict:
    """Update task status and results"""
    update_data = {
        "status": status,
        "progress": progress,
    }

    if status == "processing" and progress == 0:
        update_data["started_at"] = datetime.utcnow().isoformat()

    if status == "completed":
        update_data["completed_at"] = datetime.utcnow().isoformat()
        update_data["progress"] = 100

    if output_urls:
        update_data["output_urls"] = output_urls

    if error_message:
        update_data["error_message"] = error_message

    response = supabase.table("video_tasks").update(update_data).eq("id", task_id).execute()

    return response.data[0]


async def cancel_task(task_id: str) -> bool:
    """Cancel a task"""
    response = supabase.table("video_tasks").update({
        "status": "cancelled",
        "completed_at": datetime.utcnow().isoformat()
    }).eq("id", task_id).in_("status", ["pending", "queued", "processing"]).execute()

    return len(response.data) > 0


async def _trigger_generation_task(
    task_id: str,
    task_type: str,
    model: str,
    input_params: dict
):
    """Trigger the actual generation task"""
    # Update status to queued
    await update_task_status(task_id, "queued")

    # In production, this would call Trigger.dev or similar
    # For now, we'll use a mock implementation
    import asyncio

    async def mock_generation():
        """Mock generation process"""
        # Simulate processing
        await update_task_status(task_id, "processing", 10)
        await asyncio.sleep(2)

        await update_task_status(task_id, "processing", 30)
        await asyncio.sleep(2)

        await update_task_status(task_id, "processing", 60)
        await asyncio.sleep(2)

        await update_task_status(task_id, "processing", 90)
        await asyncio.sleep(1)

        # Complete with mock output
        mock_outputs = [
            f"https://storage.example.com/output/{task_id}_1.mp4",
            f"https://storage.example.com/output/{task_id}_2.mp4",
        ] if input_params.get("quantity", 1) > 1 else [
            f"https://storage.example.com/output/{task_id}.mp4"
        ]

        await update_task_status(
            task_id,
            "completed",
            output_urls=mock_outputs
        )

    # Start mock generation in background
    asyncio.create_task(mock_generation())
