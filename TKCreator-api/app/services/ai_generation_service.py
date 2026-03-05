import httpx
import logging
import asyncio
from typing import Dict, Any, Optional, List
from app.config import settings

logger = logging.getLogger(__name__)

class AIGenerationService:
    BASE_URL = "https://api.tu-zi.com"
    
    def __init__(self):
        self.headers = {
            "Authorization": f"Bearer {settings.SORA2_API_KEY or settings.NANO_BANANA_API_KEY}",  # Assuming same key or fallback
            "Content-Type": "application/json"
        }
        # For multipart/form-data requests, we don't set Content-Type header manually
        self.auth_header = {
            "Authorization": f"Bearer {settings.SORA2_API_KEY or settings.NANO_BANANA_API_KEY}"
        }

    async def generate_video(self, prompt: str, model: str = "sora-2", seconds: str = "10", size: str = "1280x720", input_reference_url: Optional[str] = None) -> Dict[str, Any]:
        """
        Generate video using Sora-2 model
        POST /v1/videos
        """
        url = f"{self.BASE_URL}/v1/videos"
        
        # Prepare form data
        data = {
            "model": model,
            "prompt": prompt,
            "seconds": seconds,
            "size": size
        }
        
        if input_reference_url:
            data["input_reference"] = input_reference_url

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                # Using data for form fields (multipart/form-data)
                response = await client.post(url, headers=self.auth_header, data=data)
                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Error generating video: {str(e)}")
            if hasattr(e, 'response') and e.response:
                logger.error(f"Response content: {e.response.text}")
            raise

    async def generate_image(self, prompt: str, model: str = "gemini-3-pro-image-preview", size: str = "1:1", input_reference_urls: Optional[List[str]] = None, async_mode: bool = False) -> Dict[str, Any]:
        """
        Generate image using Gemini-3-Pro model
        
        If async_mode is True (for 2k/4k models):
        POST /v1/videos (Yes, the doc says /v1/videos for async image task)
        
        If async_mode is False (for chat format):
        POST /v1/chat/completions
        """
        
        if async_mode:
            # Async mode (Task based)
            url = f"{self.BASE_URL}/v1/videos"
            data = {
                "model": model, # e.g. gemini-3-pro-image-preview-2k-async
                "prompt": prompt,
                "size": size
            }
            if input_reference_urls:
                # Pass list of URLs, httpx handles list as multiple form fields with same key
                data["input_reference"] = input_reference_urls

            try:
                async with httpx.AsyncClient(timeout=60.0) as client:
                    response = await client.post(url, headers=self.auth_header, data=data)
                    response.raise_for_status()
                    return response.json()
            except httpx.HTTPError as e:
                logger.error(f"Error generating image (async): {str(e)}")
                raise

        else:
            # Sync/Chat mode
            url = f"{self.BASE_URL}/v1/chat/completions"
            
            messages = [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt}
                    ]
                }
            ]
            
            if input_reference_urls:
                for img_url in input_reference_urls:
                    messages[0]["content"].append({
                        "type": "image_url",
                        "image_url": {"url": img_url}
                    })

            payload = {
                "model": model,
                "stream": False,
                "messages": messages
            }

            try:
                async with httpx.AsyncClient(timeout=60.0) as client:
                    response = await client.post(url, headers=self.headers, json=payload)
                    response.raise_for_status()
                    return response.json()
            except httpx.HTTPError as e:
                logger.error(f"Error generating image (chat): {str(e)}")
                raise

    async def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """
        Query task status (video or async image)
        GET /v1/videos/{id}
        """
        url = f"{self.BASE_URL}/v1/videos/{task_id}"
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(url, headers=self.auth_header)
                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Error checking task status: {str(e)}")
            raise

    async def download_file(self, url: str) -> bytes:
        """
        Download file from URL
        """
        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.get(url)
                response.raise_for_status()
                return response.content
        except httpx.HTTPError as e:
            logger.error(f"Error downloading file: {str(e)}")
            raise

ai_service = AIGenerationService()
