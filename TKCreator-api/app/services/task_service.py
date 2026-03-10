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

    async def create_image_task(self, user_id: str, prompt: str, model: str = "nano-banana", size: str = "1:1", input_reference_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Create an image generation task

        Supported models:
        - Nano Banana: nano-banana, nano-banana-pro, nano-banana-pro-2k, nano-banana-pro-4k
        - Flux Kontext: flux-kontext-pro, flux-kontext-max
        """
        credits_cost = 2

        try:
            ai_response = await ai_service.generate_image(
                prompt=prompt,
                model=model,
                size=size,
                input_reference_urls=input_reference_urls
            )

            # For chat completions format, response is synchronous
            external_task_id = ai_response.get("id", str(uuid.uuid4()))
            status = "completed"
            output_urls = []

            # Log the AI response for debugging
            logger.info(f"[DEBUG] AI Response received: {str(ai_response)[:500]}")

            # Try to extract and download image from response
            if "choices" in ai_response and len(ai_response["choices"]) > 0:
                choice = ai_response["choices"][0]
                if "message" in choice:
                    message = choice["message"]
                    if "content" in message:
                        # Check if content contains image URL or base64 data
                        content = message["content"]

                        # Case 1: URL from Tuzi API
                        if isinstance(content, str) and content.startswith("http"):
                            try:
                                logger.info(f"[DEBUG] Image URL detected: {content}")
                                # Download image from URL
                                image_content = await ai_service.download_file(content)
                                logger.info(f"[DEBUG] Image downloaded, size: {len(image_content)} bytes")
                                # Save to local storage
                                filename = f"{model}_{uuid.uuid4()[:8]}.png"
                                local_url = await storage_service.save_file(image_content, filename, "image/png")
                                output_urls = [local_url]
                                logger.info(f"[SUCCESS] Image downloaded and saved locally: {local_url}")
                            except Exception as e:
                                logger.error(f"[ERROR] Failed to download/save image: {e}", exc_info=True)
                                # Fallback to remote URL
                                output_urls = [content]
                                logger.warning(f"[FALLBACK] Using remote URL instead: {content}")

                        # Case 2: Base64 data
                        elif isinstance(content, str) and content.startswith("iVBORw0KGgo"):
                            try:
                                logger.info(f"[DEBUG] Base64 image detected, length: {len(content)}")
                                # Decode base64 and save
                                import base64
                                image_data = base64.b64decode(content)
                                filename = f"{model}_{uuid.uuid4()[:8]}.png"
                                local_url = await storage_service.save_file(image_data, filename, "image/png")
                                output_urls = [local_url]
                                logger.info(f"[SUCCESS] Base64 image saved locally: {local_url}")
                            except Exception as e:
                                logger.error(f"[ERROR] Failed to save base64 image: {e}", exc_info=True)
                                # Fallback to data URL
                                output_urls = [f"data:image/png;base64,{content}"]
                                logger.warning(f"[FALLBACK] Using data URL instead")

                        # Case 3: Nested content structure (some APIs return this)
                        elif isinstance(content, list):
                            for item in content:
                                if isinstance(item, dict) and "image_url" in item:
                                    image_url = item["image_url"].get("url")
                                    if image_url:
                                        try:
                                            image_content = await ai_service.download_file(image_url)
                                            filename = f"{model}_{uuid.uuid4()[:8]}.png"
                                            local_url = await storage_service.save_file(image_content, filename, "image/png")
                                            output_urls.append(local_url)
                                            logger.info(f"Image (nested) downloaded and saved: {local_url}")
                                        except Exception as e:
                                            logger.error(f"Failed to download nested image: {e}")
                                            output_urls.append(image_url)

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
                "input_reference_urls": input_reference_urls
            },
            "credits_cost": credits_cost,
            "status": status,
            "external_task_id": external_task_id,
            "metadata": ai_response,
            "output_urls": output_urls  # Save local/remote image URLs
        }

        logger.info(f"[DEBUG] Task created with output_urls: {output_urls}")
        logger.info(f"[DEBUG] Full task_data keys: {list(task_data.keys())}")
        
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
