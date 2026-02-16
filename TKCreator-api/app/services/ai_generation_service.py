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
    """Sora2 Video Generation Service"""

    def __init__(self):
        self.api_key = settings.SORA2_API_KEY
        self.base_url = "https://api.sora.com"  # Placeholder URL
        self.enabled = bool(self.api_key)

    async def create_generation_task(
        self,
        prompt: str,
        duration: int = 12,
        image_prompt_urls: Optional[List[str]] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a Sora2 generation task

        Returns:
            dict with task_id and status
        """
        if not self.enabled:
            logger.warning("Sora2 API not configured, using mock mode")
            return await self._mock_create_task(prompt, duration, image_prompt_urls)

        # Prepare request payload
        payload = {
            "prompt": prompt,
            "duration_seconds": duration,
            "image_prompts": image_prompt_urls or [],
            **kwargs
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/v1/generations",
                json=payload,
                headers=headers,
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()

        return {
            "task_id": data.get("id"),
            "status": "queued",
            "external_task_id": data.get("id")
        }

    async def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """Get status of a generation task"""
        if not self.enabled:
            return await self._mock_get_status(task_id)

        headers = {"Authorization": f"Bearer {self.api_key}"}

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/v1/generations/{task_id}",
                headers=headers,
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()

        return {
            "status": self._map_status(data.get("status")),
            "progress": data.get("progress", 0),
            "output_urls": data.get("output_urls", []),
            "error": data.get("error")
        }

    async def poll_until_complete(
        self,
        task_id: str,
        poll_interval: int = 5,
        timeout: int = 600
    ) -> Dict[str, Any]:
        """Poll task until completion"""
        start_time = datetime.now()

        while True:
            status_data = await self.get_task_status(task_id)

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

        # Simulate API delay
        await asyncio.sleep(0.5)

        return {
            "task_id": task_id,
            "status": "queued",
            "external_task_id": task_id,
            "mock": True
        }

    async def _mock_get_status(self, task_id: str) -> Dict[str, Any]:
        """Mock status check with simulated progress"""
        # In a real scenario, this would track progress
        # For mock, we'll use a simple state machine stored in memory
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
                # Generate mock output URL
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
    """Nano Banana Pro Image Generation Service"""

    def __init__(self):
        self.api_key = settings.NANO_BANANA_API_KEY
        self.base_url = "https://api.nanobanana.pro"  # Placeholder URL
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

        Returns:
            dict with task_id and status
        """
        if not self.enabled:
            logger.warning("Nano Banana API not configured, using mock mode")
            return await self._mock_create_task(prompt, image_urls, resolution, quantity)

        payload = {
            "prompt": prompt,
            "image_prompts": image_urls or [],
            "resolution": resolution,
            "quantity": quantity,
            **kwargs
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/v1/generate",
                json=payload,
                headers=headers,
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()

        return {
            "task_id": data.get("task_id"),
            "status": "queued",
            "external_task_id": data.get("task_id")
        }

    async def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """Get status of a generation task"""
        if not self.enabled:
            return await self._mock_get_status(task_id)

        headers = {"Authorization": f"Bearer {self.api_key}"}

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/v1/tasks/{task_id}",
                headers=headers,
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()

        return {
            "status": self._map_status(data.get("status")),
            "progress": data.get("progress", 0),
            "output_urls": data.get("output_urls", []),
            "error": data.get("error")
        }

    async def poll_until_complete(
        self,
        task_id: str,
        poll_interval: int = 3,
        timeout: int = 300
    ) -> Dict[str, Any]:
        """Poll task until completion"""
        start_time = datetime.now()

        while True:
            status_data = await self.get_task_status(task_id)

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
            "waiting": "queued",
            "processing": "processing",
            "succeeded": "completed",
            "failed": "failed",
            "cancelled": "cancelled"
        }
        return status_map.get(external_status, "processing")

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
