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
    async def create_video_task(self, user_id: str, prompt: str, model: str = "sora-2", seconds: str = "10", size: str = "1280x720", input_reference_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Create a video generation task

        Args:
            input_reference_urls: List of image URLs
                - For veo3.1/veo3.1-pro: [start_frame_url, end_frame_url]
                - For veo3.1-components: [ref1_url, ref2_url, ref3_url]
                - For other models: [single_image_url]

        Credit cost based on model (定价策略：兔子平台$5=￥3.5，实际充值￥79.2=1000积分，即1积分≈￥0.0792):
            sora-2: 2积分 (成本￥0.07，定价￥0.1584，2.3倍利润)
            sora-2-pro: 42积分 (成本￥2.8，定价￥3.3264，1.2倍利润)
            veo3: 11积分 (成本￥0.7，定价￥0.8712，1.2倍利润)
            veo3.1: 11积分 (成本￥0.7，定价￥0.8712，1.2倍利润)
            veo3.1-pro: 53积分 (成本￥3.5，定价￥4.1976，1.2倍利润)
            veo3.1-components: 11积分 (成本￥0.7，定价￥0.8712，1.2倍利润)
        """
        # 1. Calculate credits cost based on model
        credits_cost_map = {
            "sora-2": 2,
            "sora-2-pro": 42,
            "veo3": 11,
            "veo3.1": 11,
            "veo3.1-pro": 53,
            "veo3.1-components": 11,
        }
        credits_cost = credits_cost_map.get(model, 5)  # Default to 5 if model not found
        # TODO: Implement actual credit deduction logic if not already present in DB RPC

        # 2. Call AI Service
        try:
            ai_response = await ai_service.generate_video(
                prompt=prompt,
                model=model,
                seconds=seconds,
                size=size,
                input_reference_urls=input_reference_urls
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
                "input_reference_urls": input_reference_urls
            },
            "credits_cost": credits_cost,
            "status": status,
            "external_task_id": external_task_id,
            "metadata": ai_response
        }

        response = supabase.table("video_tasks").insert(task_data).execute()
        return response.data[0]

    async def create_image_task(self, user_id: str, prompt: str, model: str = "nano-banana", size: str = "1:1", quantity: int = 1, input_reference_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Create an image generation task

        Supported models:
        - Nano Banana: nano-banana, nano-banana-2, nano-banana-pro, nano-banana-pro-2k, nano-banana-pro-4k
        - Flux Kontext: flux-kontext-pro, flux-kontext-max

        Credit cost based on model (定价策略：兔子平台$5=￥3.5，实际充值￥79.2=1000积分，即1积分≈￥0.0792):
            nano-banana: 1积分 (成本￥0.042，定价￥0.0792，1.9倍利润)
            nano-banana-2: 3积分 (成本￥0.1778，定价￥0.2376，1.3倍利润)
            nano-banana-pro: 4积分 (成本￥0.2478，定价￥0.3168，1.3倍利润)
            nano-banana-pro-2k: 4积分 (成本￥0.2478，定价￥0.3168，1.3倍利润)
            nano-banana-pro-4k: 6积分 (成本￥0.2478，定价￥0.4752，1.9倍利润，4K高端)
            flux-kontext-pro: 3积分 (成本￥0.14，定价￥0.2376，1.7倍利润)
            flux-kontext-max: 6积分 (成本￥0.28，定价￥0.4752，1.7倍利润)

        Note: Rabbit API doesn't support quantity parameter.
        We make concurrent requests to generate multiple images.
        """
        # 根据模型和生成数量计算积分
        model_costs = {
            "nano-banana": 1,
            "nano-banana-2": 3,
            "nano-banana-pro": 4,
            "nano-banana-pro-2k": 4,
            "nano-banana-pro-4k": 6,
            "flux-kontext-pro": 3,
            "flux-kontext-max": 6,
        }
        base_cost = model_costs.get(model, 1)
        credits_cost = base_cost * quantity  # 根据数量计算总积分

        logger.info(f"[DEBUG] Image generation: quantity={quantity}, cost={base_cost}×{quantity}={credits_cost}")

        try:
            # 并发调用多次API生成多张图片
            import asyncio
            tasks = []
            for i in range(quantity):
                task = ai_service.generate_image(
                    prompt=prompt,
                    model=model,
                    size=size,
                    input_reference_urls=input_reference_urls
                )
                tasks.append(task)

            # 并发执行所有请求
            logger.info(f"[DEBUG] Starting {quantity} concurrent image generation requests...")
            ai_responses = await asyncio.gather(*tasks, return_exceptions=True)
            logger.info(f"[DEBUG] All requests completed. Responses: {len(ai_responses)}")

            # 收集所有成功的响应中的图片URL
            output_urls = []
            for idx, response in enumerate(ai_responses):
                if isinstance(response, Exception):
                    logger.error(f"[ERROR] Request {idx+1} failed: {response}")
                    continue

                logger.info(f"========================================")
                logger.info(f"[RABBIT API COMPLETE RESPONSE - Image {idx+1}]")
                logger.info(f"Full Response: {response}")
                if isinstance(response, dict):
                    logger.info(f"Response Keys: {list(response.keys())}")
                    if "data" in response and len(response["data"]) > 0:
                        logger.info(f"Data items: {len(response['data'])}")
                        logger.info(f"First data item: {response['data'][0]}")
                logger.info(f"========================================")

                # 提取图片URL
                if isinstance(response, dict) and "data" in response and isinstance(response["data"], list) and len(response["data"]) > 0:
                    for data_item in response["data"]:
                        if isinstance(data_item, dict) and "url" in data_item:
                            image_url = data_item["url"]
                            logger.info(f"[FOUND] Image {idx+1} URL: {image_url}")

                            try:
                                # 下载并保存到本地
                                logger.info(f"[DOWNLOAD] Starting download for image {idx+1}...")
                                image_content = await ai_service.download_file(image_url)
                                logger.info(f"[SUCCESS] Image downloaded, size: {len(image_content)} bytes")

                                # 保存到本地存储
                                filename = f"{model}_{uuid.uuid4()[:8]}_{idx}.png"
                                local_url = await storage_service.save_file(image_content, filename, "image/png")
                                output_urls.append(local_url)
                                logger.info(f"[SUCCESS] Image saved locally: {local_url}")
                            except Exception as e:
                                logger.error(f"[ERROR] Failed to download/save image {idx+1}: {e}", exc_info=True)
                                # Fallback to remote URL
                                output_urls.append(image_url)
                                logger.warning(f"[FALLBACK] Using remote URL for image {idx+1}")

            if not output_urls:
                raise Exception("所有图片生成请求都失败了")

            logger.info(f"[DEBUG] Total images generated: {len(output_urls)}")

            # 使用第一个响应的ID作为external_task_id
            first_response = ai_responses[0]
            if isinstance(first_response, dict):
                external_task_id = first_response.get("id", str(uuid.uuid4()))
            else:
                external_task_id = str(uuid.uuid4())
            status = "completed"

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
                "quantity": quantity,
                "input_reference_urls": input_reference_urls
            },
            "credits_cost": credits_cost,
            "status": status,
            "external_task_id": external_task_id,
            "metadata": {"responses": ai_responses},  # 保存所有响应
            "output_urls": output_urls  # Save local/remote image URLs
        }

        logger.info(f"[DEBUG] Task created with output_urls: {output_urls}")
        logger.info(f"[DEBUG] Total images: {len(output_urls)}")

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
