"""
Task service - handles video/image generation tasks
"""
from typing import Optional, List
from datetime import datetime
import uuid
import asyncio

from supabase import create_client, Client
from loguru import logger

from app.config import settings
from app.services.ai_generation_service import get_sora2_service, get_nano_banana_service
from app.services.storage_service import get_storage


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
    """Trigger the actual generation task using AI services"""
    # Update status to queued
    await update_task_status(task_id, "queued")

    # Get appropriate AI service based on model
    if "sora" in model.lower() or "veo" in model.lower():
        ai_service = get_sora2_service()
    elif "nano" in model.lower() or "banana" in model.lower():
        ai_service = get_nano_banana_service()
    else:
        # Default to Sora2 for video tasks
        ai_service = get_sora2_service()

    async def run_generation():
        """Run the generation process"""
        try:
            # Step 1: Create external generation task
            logger.info(f"Creating generation task for {task_id}")

            # Prepare parameters based on task type
            if task_type == "image_model":
                # Image generation
                generation_task = await ai_service.create_generation_task(
                    prompt=input_params.get("prompt", ""),
                    image_urls=input_params.get("image_urls", []),
                    resolution=input_params.get("resolution", "1024x1024"),
                    quantity=input_params.get("quantity", 1)
                )
            else:
                # Video generation
                generation_task = await ai_service.create_generation_task(
                    prompt=input_params.get("prompt", ""),
                    duration=input_params.get("duration", 12),
                    image_prompt_urls=input_params.get("image_urls", []),
                    model_specific_params=input_params.get("model_specific_params", {})
                )

            external_task_id = generation_task.get("external_task_id")
            logger.info(f"External task created: {external_task_id}")

            # Step 2: Update status to processing
            await update_task_status(task_id, "processing", 10)

            # Step 3: Poll until completion
            logger.info(f"Polling task {external_task_id}...")
            result = await ai_service.poll_until_complete(
                external_task_id,
                poll_interval=5,
                timeout=settings.TASK_TIMEOUT_SECONDS
            )

            if result["status"] == "completed":
                # Step 4: Download and save output files
                storage = get_storage()
                output_urls = []

                for url in result.get("output_urls", []):
                    try:
                        # Download and save file
                        file_type = "image" if task_type == "image_model" else "video"
                        local_url = await storage.download_and_save(
                            url,
                            filename=f"{task_id}_{uuid.uuid4().hex[:8]}",
                            file_type=file_type
                        )
                        output_urls.append(local_url)
                        logger.info(f"Saved file to: {local_url}")
                    except Exception as e:
                        logger.error(f"Failed to download {url}: {e}")
                        # Use original URL as fallback
                        output_urls.append(url)

                # Step 5: Update task as completed
                await update_task_status(
                    task_id,
                    "completed",
                    output_urls=output_urls
                )
                logger.info(f"Task {task_id} completed successfully")

            elif result["status"] == "failed":
                await update_task_status(
                    task_id,
                    "failed",
                    error_message=result.get("error", "Unknown error")
                )
                logger.error(f"Task {task_id} failed: {result.get('error')}")

            elif result["status"] == "cancelled":
                await update_task_status(task_id, "cancelled")
                logger.info(f"Task {task_id} was cancelled")

        except Exception as e:
            logger.error(f"Generation task failed: {e}")
            await update_task_status(
                task_id,
                "failed",
                error_message=str(e)
            )

    # Start generation in background
    asyncio.create_task(run_generation())
