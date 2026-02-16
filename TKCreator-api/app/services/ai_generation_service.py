"""
AI Video Generation Services
Integrates with Sora2, Veo3, and Nano Banana APIs
"""
import asyncio
import httpx
from typing import Optional, Dict, Any, List
from datetime import datetime
from loguru import logger

from app.config import settings
from app.services.storage_service import get_storage


class Sora2Service:
    """Sora2 Video Generation Service

    API Docs: https://tuzi-api.apifox.cn/359269497e0
    - POST /v1/videos - 生成视频
    - GET /v1/videos/{video_id} - 查询视频
    """

    def __init__(self):
        self.api_key = settings.SORA2_API_KEY
        self.base_url = "https://api.tu-zi.com"
        self.enabled = bool(self.api_key)

    async def create_generation_task(
        self,
        prompt: str,
        duration: int = 12,
        image_prompt_urls: Optional[List[str]] = None,
        size: str = "720x1280",
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a Sora2 generation task

        Args:
            prompt: 视频生成提示词
            duration: 视频时长 (4, 8, 12, 25 秒)
            image_prompt_urls: 参考图片 URL 列表
            size: 视频尺寸 "1280x720"(横屏) 或 "720x1280"(竖屏)

        Returns:
            dict with task_id and status
        """
        if not self.enabled:
            logger.warning("Sora2 API not configured, using mock mode")
            return await self._mock_create_task(prompt, duration, image_prompt_urls)

        # Map duration to API values
        # default 分组：10, 15, 25 | openai 分组：4, 8, 12
        if duration <= 4:
            seconds = "4"
        elif duration <= 8:
            seconds = "8"
        elif duration <= 12:
            seconds = "12"
        else:
            seconds = "25"

        # Prepare form data (multipart/form-data)
        form_data = httpx.FormData()
        form_data.append("model", "sora-2")
        form_data.append("prompt", prompt)
        form_data.append("seconds", seconds)
        form_data.append("size", size)

        # Add image reference if provided
        if image_prompt_urls:
            for url in image_prompt_urls:
                if url.startswith("http"):
                    # Download and upload as file
                    try:
                        async with httpx.AsyncClient() as client:
                            response = await client.get(url, timeout=30.0)
                            if response.status_code == 200:
                                form_data.append(
                                    "input_reference",
                                    response.content,
                                    filename="reference_image.jpg"
                                )
                    except Exception as e:
                        logger.warning(f"Failed to download reference image: {e}")

        headers = {
            "Authorization": f"Bearer {self.api_key}"
            # Content-Type will be set automatically with boundary
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/v1/videos",
                    data=form_data,
                    headers=headers,
                    timeout=60.0
                )
                response.raise_for_status()
                data = response.json()

            logger.info(f"Sora2 task created: {data.get('id')}")
            return {
                "task_id": data.get("id"),
                "status": self._map_status(data.get("status")),
                "progress": data.get("progress", 0),
                "external_task_id": data.get("id")
            }
        except httpx.HTTPError as e:
            logger.error(f"Sora2 API error: {e}")
            raise

    async def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """
        Get status of a generation task

        API: GET /v1/videos/{video_id}
        """
        if not self.enabled:
            return await self._mock_get_status(task_id)

        headers = {"Authorization": f"Bearer {self.api_key}"}

        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/v1/videos/{task_id}",
                    headers=headers,
                    timeout=30.0
                )
                response.raise_for_status()
                data = response.json()

            return {
                "status": self._map_status(data.get("status")),
                "progress": data.get("progress", 0),
                "output_urls": [data.get("video_url")] if data.get("video_url") else [],
                "error": data.get("error"),
                "size": data.get("size")
            }
        except httpx.HTTPError as e:
            logger.error(f"Sora2 status API error: {e}")
            return {
                "status": "failed",
                "progress": 0,
                "error": str(e)
            }

    async def poll_until_complete(
        self,
        task_id: str,
        poll_interval: int = 5,
        timeout: int = 600
    ) -> Dict[str, Any]:
        """Poll task until completion"""
        start_time = datetime.now()
        logger.info(f"Start polling Sora2 task: {task_id}")

        while True:
            status_data = await self.get_task_status(task_id)
            logger.info(f"Task {task_id} status: {status_data['status']}, progress: {status_data['progress']}%")

            if status_data["status"] in ["completed", "failed", "cancelled"]:
                return status_data

            # Check timeout
            if (datetime.now() - start_time).seconds > timeout:
                return {
                    "status": "failed",
                    "error": "Task timeout exceeded"
                }

            await asyncio.sleep(poll_interval)

    def _map_status(self, external_status: str) -> str:
        """Map external API status to internal status"""
        status_map = {
            "queued": "queued",
            "processing": "processing",
            "completed": "completed",
            "failed": "failed",
            "cancelled": "cancelled"
        }
        return status_map.get(external_status, "processing")

    async def _mock_create_task(
        self,
        prompt: str,
        duration: int,
        image_prompt_urls: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """Mock task creation for testing"""
        import uuid
        task_id = f"sora2_{uuid.uuid4().hex[:8]}"

        await asyncio.sleep(0.5)

        return {
            "task_id": task_id,
            "status": "queued",
            "external_task_id": task_id,
            "mock": True
        }

    async def _mock_get_status(self, task_id: str) -> Dict[str, Any]:
        """Mock status check with simulated progress"""
        if not hasattr(self, '_mock_tasks'):
            self._mock_tasks = {}

        if task_id not in self._mock_tasks:
            self._mock_tasks[task_id] = {
                "progress": 0,
                "status": "queued",
                "created_at": datetime.now()
            }

        task = self._mock_tasks[task_id]
        elapsed = (datetime.now() - task["created_at"]).seconds

        # Simulate progress
        if elapsed < 2:
            task["status"] = "queued"
            task["progress"] = 0
        elif elapsed < 8:
            task["status"] = "processing"
            task["progress"] = min(90, 10 + (elapsed - 2) * 15)
        else:
            task["status"] = "completed"
            task["progress"] = 100
            if "output_urls" not in task:
                storage = get_storage()
                task["output_urls"] = [
                    f"https://storage.example.com/mock/{task_id}.mp4"
                ]

        return {
            "status": task["status"],
            "progress": task["progress"],
            "output_urls": task.get("output_urls", []),
            "error": None
        }


class NanoBananaService:
    """Nano Banana Pro Image Generation Service

    API Docs: https://tuzi-api.apifox.cn/412175236e0
    - POST /v1/videos - 创建图片任务
    - GET /v1/videos/{id} - 查询图片任务
    """

    def __init__(self):
        self.api_key = settings.NANO_BANANA_API_KEY
        self.base_url = "https://api.tu-zi.com"
        self.enabled = bool(self.api_key)

    async def create_generation_task(
        self,
        prompt: str,
        image_urls: Optional[List[str]] = None,
        resolution: str = "1024x1024",
        quantity: int = 1,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a Nano Banana generation task

        Args:
            prompt: 图片生成提示词
            image_urls: 参考图片 URL 列表
            resolution: 分辨率/比例 (e.g., "1:1", "16:9", "9:16")
            quantity: 生成数量

        Returns:
            dict with task_id and status
        """
        if not self.enabled:
            logger.warning("Nano Banana API not configured, using mock mode")
            return await self._mock_create_task(prompt, image_urls, resolution, quantity)

        # Map resolution to aspect ratio
        # Supported: 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9
        aspect_ratio = self._resolution_to_aspect_ratio(resolution)

        # Use gemini image model (async)
        model = "gemini-3-pro-image-preview-2k-async"

        # Prepare form data
        form_data = httpx.FormData()
        form_data.append("model", model)
        form_data.append("prompt", prompt)
        form_data.append("size", aspect_ratio)

        # Add image references if provided
        if image_urls:
            for url in image_urls:
                if url.startswith("http"):
                    try:
                        async with httpx.AsyncClient() as client:
                            response = await client.get(url, timeout=30.0)
                            if response.status_code == 200:
                                form_data.append(
                                    "input_reference",
                                    response.content,
                                    filename="reference.png"
                                )
                    except Exception as e:
                        logger.warning(f"Failed to download reference image: {e}")

        headers = {
            "Authorization": f"Bearer {self.api_key}"
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/v1/videos",
                    data=form_data,
                    headers=headers,
                    timeout=60.0
                )
                response.raise_for_status()
                data = response.json()

            logger.info(f"Nano Banana task created: {data.get('id')}")
            return {
                "task_id": data.get("id"),
                "status": self._map_status(data.get("status")),
                "progress": data.get("progress", 0),
                "external_task_id": data.get("id")
            }
        except httpx.HTTPError as e:
            logger.error(f"Nano Banana API error: {e}")
            raise

    async def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """
        Get status of a generation task

        API: GET /v1/videos/{id}
        """
        if not self.enabled:
            return await self._mock_get_status(task_id)

        headers = {"Authorization": f"Bearer {self.api_key}"}

        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/v1/videos/{task_id}",
                    headers=headers,
                    timeout=30.0
                )
                response.raise_for_status()
                data = response.json()

            return {
                "status": self._map_status(data.get("status")),
                "progress": data.get("progress", 0),
                "output_urls": [data.get("video_url")] if data.get("video_url") else [],
                "error": data.get("error")
            }
        except httpx.HTTPError as e:
            logger.error(f"Nano Banana status API error: {e}")
            return {
                "status": "failed",
                "progress": 0,
                "error": str(e)
            }

    async def poll_until_complete(
        self,
        task_id: str,
        poll_interval: int = 3,
        timeout: int = 300
    ) -> Dict[str, Any]:
        """Poll task until completion"""
        start_time = datetime.now()
        logger.info(f"Start polling Nano Banana task: {task_id}")

        while True:
            status_data = await self.get_task_status(task_id)
            logger.info(f"Task {task_id} status: {status_data['status']}, progress: {status_data['progress']}%")

            if status_data["status"] in ["completed", "failed", "cancelled"]:
                return status_data

            if (datetime.now() - start_time).seconds > timeout:
                return {
                    "status": "failed",
                    "error": "Task timeout exceeded"
                }

            await asyncio.sleep(poll_interval)

    def _map_status(self, external_status: str) -> str:
        """Map external API status to internal status"""
        status_map = {
            "queued": "queued",
            "processing": "processing",
            "completed": "completed",
            "failed": "failed",
            "cancelled": "cancelled"
        }
        return status_map.get(external_status, "processing")

    def _resolution_to_aspect_ratio(self, resolution: str) -> str:
        """Map resolution to aspect ratio"""
        # Common mappings
        ratio_map = {
            "1024x1024": "1:1",
            "1280x720": "16:9",
            "720x1280": "9:16",
            "1536x1024": "3:2",
            "1024x1536": "2:3",
            "1440x1080": "4:3",
            "1080x1440": "3:4",
        }
        return ratio_map.get(resolution, "1:1")

    async def _mock_create_task(
        self,
        prompt: str,
        image_urls: Optional[List[str]] = None,
        resolution: str = "1024x1024",
        quantity: int = 1
    ) -> Dict[str, Any]:
        """Mock task creation"""
        import uuid
        task_id = f"banana_{uuid.uuid4().hex[:8]}"

        await asyncio.sleep(0.3)

        return {
            "task_id": task_id,
            "status": "queued",
            "external_task_id": task_id,
            "mock": True
        }

    async def _mock_get_status(self, task_id: str) -> Dict[str, Any]:
        """Mock status check"""
        if not hasattr(self, '_mock_tasks'):
            self._mock_tasks = {}

        if task_id not in self._mock_tasks:
            self._mock_tasks[task_id] = {
                "progress": 0,
                "status": "queued",
                "created_at": datetime.now()
            }

        task = self._mock_tasks[task_id]
        elapsed = (datetime.now() - task["created_at"]).seconds

        if elapsed < 1:
            task["status"] = "queued"
            task["progress"] = 0
        elif elapsed < 5:
            task["status"] = "processing"
            task["progress"] = min(90, 20 + (elapsed - 1) * 20)
        else:
            task["status"] = "completed"
            task["progress"] = 100
            if "output_urls" not in task:
                storage = get_storage()
                task["output_urls"] = [
                    f"https://storage.example.com/mock/{task_id}_img.png"
                ]

        return {
            "status": task["status"],
            "progress": task["progress"],
            "output_urls": task.get("output_urls", []),
            "error": None
        }


# Singleton instances
_sora2_service: Optional[Sora2Service] = None
_nano_banana_service: Optional[NanoBananaService] = None


def get_sora2_service() -> Sora2Service:
    """Get Sora2 service instance"""
    global _sora2_service
    if _sora2_service is None:
        _sora2_service = Sora2Service()
    return _sora2_service


def get_nano_banana_service() -> NanoBananaService:
    """Get Nano Banana service instance"""
    global _nano_banana_service
    if _nano_banana_service is None:
        _nano_banana_service = NanoBananaService()
    return _nano_banana_service
