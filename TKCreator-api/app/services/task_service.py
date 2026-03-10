import uuid
import logging
from datetime import datetime
from typing import Optional, Dict, Any, List
from supabase import create_client, Client
from app.config import settings
from app.services.ai_generation_service import ai_service
from app.services.storage_service import storage_service
from app.core.exceptions import handle_ai_service_error, AIServiceException

logger = logging.getLogger(__name__)

# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)

class TaskService:
    async def create_video_task(self, user_id: str, prompt: str, model: str = "sora-2", seconds: str = "10", size: str = "1280x720", input_reference_url: Optional[str] = None) -> Dict[str, Any]:
        """
        Create a video generation task
        """
        # 1. Deduct credits (Mocking credit cost for now, e.g. 5 credits)
        credits_cost = 5
        # TODO: Implement actual credit deduction logic if not already present in DB RPC
        
        # 2. Call AI Service
        try:
            ai_response = await ai_service.generate_video(
                prompt=prompt,
                model=model,
                seconds=seconds,
                size=size,
                input_reference_url=input_reference_url
            )
            external_task_id = ai_response.get("id")
            status = ai_response.get("status", "pending")
        except Exception as e:
            logger.error(f"Failed to call AI service: {e}")
            # Convert to user-friendly exception
            friendly_error = handle_ai_service_error(e)
            raise friendly_error

        # 3. Create task in DB
        task_data = {
            "user_id": user_id,
            "task_type": "video_model",
            "model": model,
            "input_params": {
                "prompt": prompt,
                "seconds": seconds,
                "size": size,
                "input_reference_url": input_reference_url
            },
            "credits_cost": credits_cost,
            "status": status,
            "external_task_id": external_task_id,
            "metadata": ai_response
        }

        response = supabase.table("video_tasks").insert(task_data).execute()
        return response.data[0]

    async def create_image_task(self, user_id: str, prompt: str, model: str = "gemini-3-pro-image-preview", size: str = "1:1", input_reference_urls: Optional[List[str]] = None, async_mode: bool = False) -> Dict[str, Any]:
        """
        Create an image generation task
        """
        credits_cost = 2
        
        try:
            ai_response = await ai_service.generate_image(
                prompt=prompt,
                model=model,
                size=size,
                input_reference_urls=input_reference_urls,
                async_mode=async_mode
            )
            
            if async_mode:
                external_task_id = ai_response.get("id")
                status = ai_response.get("status", "pending")
                output_urls = []
            else:
                external_task_id = ai_response.get("id", str(uuid.uuid4()))
                status = "completed"
                output_urls = [] 
                # TODO: Extract URL from chat response
                
        except Exception as e:
            logger.error(f"Failed to call AI service: {e}")
            # Convert to user-friendly exception
            friendly_error = handle_ai_service_error(e)
            raise friendly_error

        task_data = {
            "user_id": user_id,
            "task_type": "image_model",
            "model": model,
            "input_params": {
                "prompt": prompt,
                "size": size,
                "input_reference_urls": input_reference_urls,
                "async_mode": async_mode
            },
            "credits_cost": credits_cost,
            "status": status,
            "external_task_id": external_task_id,
            "metadata": ai_response
        }
        
        response = supabase.table("video_tasks").insert(task_data).execute()
        return response.data[0]

    async def get_task_status(self, task_id: str, user_id: str) -> Dict[str, Any]:
        """
        Get task status and update if necessary
        """
        # 1. Get task from DB
        response = supabase.table("video_tasks").select("*").eq("id", task_id).eq("user_id", user_id).execute()
        if not response.data:
            return None
        
        task = response.data[0]
        
        # 2. If status is pending/processing, check with AI service
        if task["status"] in ["pending", "queued", "processing", "in_progress"]:
            external_id = task.get("external_task_id")
            if external_id:
                try:
                    ai_status = await ai_service.get_task_status(external_id)
                    current_status = ai_status.get("status")
                    
                    if current_status == "in_progress":
                        db_status = "processing"
                    elif current_status == "queued":
                        db_status = "queued"
                    elif current_status == "completed":
                        db_status = "completed"
                    elif current_status == "failed":
                        db_status = "failed"
                    else:
                        db_status = "pending"
                    
                    update_data = {
                        "status": db_status,
                        "progress": ai_status.get("progress", 0),
                        "metadata": ai_status
                    }
                    
                    if db_status == "completed":
                        video_url = ai_status.get("video_url")
                        if video_url:
                            file_content = await ai_service.download_file(video_url)
                            ext = ".mp4" if task["task_type"] == "video_model" else ".jpg" 
                            if ".png" in video_url: ext = ".png"
                            elif ".jpg" in video_url: ext = ".jpg"
                            elif ".webp" in video_url: ext = ".webp"
                            
                            filename = f"{task['id']}{ext}"
                            local_path = await storage_service.save_file(file_content, filename)
                            
                            update_data["output_urls"] = [local_path]
                            update_data["completed_at"] = datetime.now().isoformat()
                    
                    supabase.table("video_tasks").update(update_data).eq("id", task_id).execute()
                    task.update(update_data)
                    
                except Exception as e:
                    logger.error(f"Error updating task status: {e}")
        
        return task

    async def get_user_tasks(
        self,
        user_id: str,
        page: int = 1,
        limit: int = 20,
        status: Optional[str] = None,
        task_type: Optional[str] = None
    ) -> Dict[str, Any]:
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

task_service = TaskService()
