import httpx
import logging
import asyncio
import uuid
from typing import Dict, Any, Optional, List
from app.config import settings

logger = logging.getLogger(__name__)

def encode_multipart_formdata(fields: Dict[str, Any]) -> tuple[bytes, str]:
    """
    Encode a multipart/form-data request body manually to match exact API requirements
    Based on the Python example from Rabbit API documentation
    """
    boundary = str(uuid.uuid4())
    lines = []

    for key, value in fields.items():
        lines.append(f'--{boundary}'.encode('utf-8'))
        lines.append(f'Content-Disposition: form-data; name={key};'.encode('utf-8'))
        lines.append('Content-Type: text/plain'.encode('utf-8'))
        lines.append(b'')
        lines.append(str(value).encode('utf-8'))

    lines.append(f'--{boundary}--'.encode('utf-8'))
    lines.append(b'')

    body = b'\r\n'.join(lines)
    content_type = f'multipart/form-data; boundary={boundary}'

    return body, content_type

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
        POST /v1/videos with multipart/form-data format

        Models:
        - sora-2: requires 'seconds' parameter (supports 10, 15, 25 seconds for default group)
        - sora-2-pro: requires 'seconds' parameter (supports 10, 15, 25 seconds)
        - sora-2-4s, sora-2-8s, sora-2-12s: fixed duration, no 'seconds' parameter needed

        Reference: https://tuzi-api.apifox.cn/359269497e0
        """
        url = f"{self.BASE_URL}/v1/videos"

        # Log parameters for debugging
        logger.info(f"[DEBUG] Generating video with model={model}, prompt={prompt[:50]}, seconds={seconds}, size={size}")

        # Build form data fields
        fields = {
            "model": model,
            "prompt": prompt,
            "size": size
        }

        # sora-2 and sora-2-pro require seconds parameter; sora-2-4s/8s/12s do not
        if model in ["sora-2", "sora-2-pro"]:
            fields["seconds"] = seconds

        if input_reference_url:
            fields["input_reference"] = input_reference_url

        logger.info(f"[DEBUG] Request fields: {fields}")

        try:
            # Manually encode multipart/form-data to match Rabbit API requirements
            body, content_type = encode_multipart_formdata(fields)

            logger.info(f"[DEBUG] Content-Type: {content_type}")
            logger.info(f"[DEBUG] Body preview (first 500 chars): {body[:500]}")

            headers = {
                "Authorization": f"Bearer {settings.SORA2_API_KEY or settings.NANO_BANANA_API_KEY}",
                "Content-Type": content_type
            }

            # Create AsyncClient with explicit limits
            limits = httpx.Limits(max_keepalive_connections=5, max_connections=10)
            async with httpx.AsyncClient(timeout=60.0, limits=limits) as client:
                response = await client.post(url, headers=headers, content=body)
                logger.info(f"[DEBUG] API Response status: {response.status_code}")

                if response.status_code != 200:
                    logger.error(f"[DEBUG] API Response content: {response.text}")

                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Error generating video: {str(e)}")
            if hasattr(e, 'response') and e.response:
                logger.error(f"Response content: {e.response.text}")
            raise

    async def generate_image(self, prompt: str, model: str = "nano-banana", size: str = "1:1", input_reference_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Generate single image using supported models

        Supported models:
        - Nano Banana: nano-banana, nano-banana-pro, nano-banana-pro-2k, nano-banana-pro-4k
        - Flux Kontext: flux-kontext-pro, flux-kontext-max

        Uses POST /v1/images/generations (CORRECT ENDPOINT)

        Reference: https://tuzi-api.apifox.cn/343646955e0

        Request format:
        {
            "model": "nano-banana",
            "prompt": "a beautiful cat",
            "image": ["url1", "url2"],  // Optional: multiple reference images
            "size": "1:1",
            "quality": "standard",      // Optional: standard, 4k
            "response_format": "url"    // Optional: url, b64_json
        }

        Response format:
        {
            "created": 1234567890,
            "data": [
                {
                    "url": "https://..."
                }
            ]
        }

        Note: Rabbit API doesn't support quantity parameter.
        To generate multiple images, call this method multiple times concurrently.
        """
        url = f"{self.BASE_URL}/v1/images/generations"

        # Build payload according to Rabbit API documentation
        payload = {
            "model": model,
            "prompt": prompt,
            "size": size,
            "response_format": "url"  # Request URL instead of base64
        }

        # Add quality parameter for high-res models
        if model.endswith("pro-2k") or model.endswith("pro-4k") or model.endswith("max"):
            payload["quality"] = "4k"

        # Add reference images (multiple support)
        if input_reference_urls:
            # 清理base64字符串，移除data:image/xxx;base64,前缀
            cleaned_images = []
            for idx, img in enumerate(input_reference_urls):
                if isinstance(img, str) and img.startswith("data:image"):
                    # 提取纯base64数据
                    base64_data = img.split(",")[1]
                    cleaned_images.append(base64_data)
                    logger.info(f"[DEBUG] Image {idx+1}: Base64, length={len(base64_data)}, preview={base64_data[:50]}...")
                else:
                    # 可能是URL，直接使用
                    cleaned_images.append(img)
                    logger.info(f"[DEBUG] Image {idx+1}: URL, {img[:100]}...")
            payload["image"] = cleaned_images

        logger.info(f"[DEBUG] Image generation request:")
        logger.info(f"  URL: {url}")
        logger.info(f"  Model: {model}")
        logger.info(f"  Prompt: {prompt[:100]}...")
        logger.info(f"  Size: {size}")
        logger.info(f"  Reference images: {len(input_reference_urls) if input_reference_urls else 0}")
        if input_reference_urls:
            logger.info(f"  Image array in payload: {len(payload.get('image', []))} images")

        # 计算请求大小（用于调试）
        import json
        payload_size = len(json.dumps(payload))
        logger.info(f"[DEBUG] Payload size: {payload_size / 1024 / 1024:.2f} MB")

        try:
            # 增加超时时间到5分钟（300秒），支持大图片上传
            async with httpx.AsyncClient(timeout=300.0) as client:
                response = await client.post(url, headers=self.headers, json=payload)
                logger.info(f"[DEBUG] Image generation API Response status: {response.status_code}")

                if response.status_code != 200:
                    logger.error(f"[DEBUG] API Response content: {response.text}")

                response.raise_for_status()

                # Parse JSON response
                result = response.json()

                # Print COMPLETE response for debugging
                logger.info(f"========================================")
                logger.info(f"[RABBIT API COMPLETE RESPONSE]")
                logger.info(f"Model: {model}")
                logger.info(f"Full Response: {result}")
                logger.info(f"Response Keys: {list(result.keys()) if isinstance(result, dict) else 'Not a dict'}")
                if "data" in result and len(result["data"]) > 0:
                    logger.info(f"First data item: {result['data'][0]}")
                logger.info(f"========================================")

                return result
        except httpx.HTTPError as e:
            logger.error(f"Error generating image: {str(e)}")
            if hasattr(e, 'response') and e.response:
                logger.error(f"Response content: {e.response.text}")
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
