import httpx
import logging
import asyncio
import uuid
import re
from typing import Dict, Any, Optional, List
from app.config import settings

logger = logging.getLogger(__name__)

def encode_multipart_formdata(fields: Dict[str, Any], files: Optional[List[tuple]] = None) -> tuple[bytes, str]:
    """
    Encode a multipart/form-data request body manually to match exact API requirements
    Based on the Python example from Rabbit API documentation

    Args:
        fields: Dictionary of simple form fields (model, prompt, size, etc.)
        files: List of tuples for file uploads: [(field_name, file_url), ...]
               For veo3.1 API, this would be [('input_reference', url1), ('input_reference', url2)]
    """
    boundary = str(uuid.uuid4())
    lines = []

    # Add simple fields
    for key, value in fields.items():
        lines.append(f'--{boundary}'.encode('utf-8'))
        lines.append(f'Content-Disposition: form-data; name="{key}"'.encode('utf-8'))
        lines.append('Content-Type: text/plain'.encode('utf-8'))
        lines.append(b'')
        lines.append(str(value).encode('utf-8'))

    # Add file fields (URLs for input_reference)
    if files:
        for field_name, file_url in files:
            lines.append(f'--{boundary}'.encode('utf-8'))
            # For Rabbit API, we send the URL directly as a form field
            # The API will download from the URL
            lines.append(f'Content-Disposition: form-data; name="{field_name}"'.encode('utf-8'))
            lines.append('Content-Type: text/plain'.encode('utf-8'))
            lines.append(b'')
            lines.append(str(file_url).encode('utf-8'))

    lines.append(f'--{boundary}--'.encode('utf-8'))
    lines.append(b'')

    body = b'\r\n'.join(lines)
    content_type = f'multipart/form-data; boundary={boundary}'

    return body, content_type

class AIGenerationService:
    BASE_URL = "https://api.tu-zi.com"
    
    def __init__(self):
        # 调试：记录API密钥配置情况
        logger.info("=" * 60)
        logger.info("[API KEY CONFIGURATION]")
        logger.info(f"FLUX_API_KEY exists: {bool(settings.FLUX_API_KEY)}")
        logger.info(f"NANO_BANANA_API_KEY exists: {bool(settings.NANO_BANANA_API_KEY)}")
        logger.info(f"SORA2_API_KEY exists: {bool(settings.SORA2_API_KEY)}")

        # 确定使用的Flux密钥
        flux_key_to_use = settings.FLUX_API_KEY or settings.NANO_BANANA_API_KEY
        if settings.FLUX_API_KEY:
            logger.info(f"[INFO] Using FLUX_API_KEY (Flux原生分组)")
            logger.info(f"[DEBUG] FLUX_API_KEY前10字符: {settings.FLUX_API_KEY[:10]}...")
        else:
            logger.warning("[WARNING] FLUX_API_KEY not set, falling back to NANO_BANANA_API_KEY (default分组)")
            logger.warning("[WARNING] This will cause Flux models to fail! Please set FLUX_API_KEY in .env")

        self.headers = {
            "Authorization": f"Bearer {settings.SORA2_API_KEY or settings.NANO_BANANA_API_KEY}",  # Assuming same key or fallback
            "Content-Type": "application/json"
        }
        # For multipart/form-data requests, we don't set Content-Type header manually
        self.auth_header = {
            "Authorization": f"Bearer {settings.SORA2_API_KEY or settings.NANO_BANANA_API_KEY}"
        }
        # Flux专用headers（使用Flux原生分组密钥）
        self.flux_headers = {
            "Authorization": f"Bearer {flux_key_to_use}",
            "Content-Type": "application/json"
        }
        logger.info("=" * 60)

    async def generate_video(self, prompt: str, model: str = "sora-2", seconds: str = "10", size: str = "1280x720", input_reference_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Generate video using various models

        Models:
        - sora-2: requires 'seconds' parameter (supports 10, 15, 25 seconds)
        - sora-2-pro: requires 'seconds' parameter (supports 10, 15, 25 seconds)
        - veo3: basic Veo model
        - veo3.1: supports start and end frames (2 images in input_reference)
        - veo3.1-pro: supports start and end frames (2 images in input_reference)
        - veo3.1-components: supports 3 reference images in input_reference

        POST /v1/videos with multipart/form-data format

        Reference:
        - Sora: https://tuzi-api.apifox.cn/359269497e0
        - Veo: https://tuzi-api.apifox.cn/ (Veo video generation)
        """
        url = f"{self.BASE_URL}/v1/videos"

        # Log parameters for debugging
        logger.info(f"[DEBUG] Generating video with model={model}, prompt={prompt[:50]}, seconds={seconds}, size={size}")
        logger.info(f"[DEBUG] input_reference_urls: {input_reference_urls}")

        # Build form data fields
        fields = {
            "model": model,
            "prompt": prompt,
            "size": size
        }

        # sora-2 and sora-2-pro require seconds parameter
        if model in ["sora-2", "sora-2-pro"]:
            fields["seconds"] = seconds
        # veo3.1 models also support seconds parameter
        elif model.startswith("veo3.1"):
            # veo3.1 supports 8 seconds
            fields["seconds"] = "8"

        # Prepare file uploads for input_reference
        files = None
        if input_reference_urls:
            files = [("input_reference", url) for url in input_reference_urls]
            logger.info(f"[DEBUG] Adding {len(files)} input_reference files")

        logger.info(f"[DEBUG] Request fields: {fields}")
        if files:
            logger.info(f"[DEBUG] Files: {[(f[0], f[1][:50] + '...') for f in files]}")

        try:
            # Manually encode multipart/form-data to match Rabbit API requirements
            body, content_type = encode_multipart_formdata(fields, files)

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

    def _is_flux_model(self, model: str) -> bool:
        """
        判断是否是Flux系列模型
        Flux模型列表：
        - bfl-flux-2-pro
        - bfl-flux-2-max
        - bfl-flux-2-flex
        - flux-kontext-pro
        - flux-kontext-max
        """
        flux_models = [
            "bfl-flux-2-pro",
            "bfl-flux-2-max",
            "bfl-flux-2-flex",
            "flux-kontext-pro",
            "flux-kontext-max"
        ]
        return model in flux_models

    def _parse_size_to_dimensions(self, size: str) -> tuple[int, int]:
        """
        将比例尺寸转换为具体的像素尺寸
        支持：
        - "1:1" -> 1024x1024
        - "16:9" -> 1344x768
        - "9:16" -> 768x1344
        - "4:3" -> 1152x896
        - "3:4" -> 896x1152
        - "2:3" -> 768x1152
        - "3:2" -> 1152x768
        """
        size_map = {
            "1:1": (1024, 1024),
            "16:9": (1344, 768),
            "9:16": (768, 1344),
            "4:3": (1152, 896),
            "3:4": (896, 1152),
            "2:3": (768, 1152),
            "3:2": (1152, 768)
        }
        return size_map.get(size, (1024, 1024))

    async def generate_image_flux(self, prompt: str, model: str = "flux-kontext-pro",
                                  size: str = "1:1", input_reference_urls: Optional[List[str]] = None,
                                  steps: int = 40, seed: Optional[int] = None) -> Dict[str, Any]:
        """
        使用Flux原生API生成图像

        Flux API文档：https://tuzi-api.apifox.cn/
        端点：POST /flux/v1/{model}

        参数说明：
        - prompt: 提示词（必需）
        - input_image: 参考图1（可选），URL或base64
        - input_image_2到input_image_8: 参考图2-8（可选）
        - width: 宽度，必须是16的倍数
        - height: 高度，必须是16的倍数
        - steps: 迭代步数，默认40
        - prompt_upsampling: 是否启用提示词放大，默认false
        - seed: 随机种子
        - safety_tolerance: 安全容忍度，默认2
        - interval: 输出间隔，默认2
        - output_format: 输出格式，如"jpeg", "png"

        注意：
        1. Flux API使用《flux 原生》分组的密钥
        2. 返回的URL链接有效期约1小时，需尽快下载
        3. 最多支持8张参考图（input_image + input_image_2到input_image_8）
        """
        # 解析尺寸
        width, height = self._parse_size_to_dimensions(size)

        # 构建请求URL
        url = f"{self.BASE_URL}/flux/v1/{model}"

        # 构建请求体
        payload = {
            "prompt": prompt,
            "width": width,
            "height": height,
            "steps": steps,
            "prompt_upsampling": False,
            "seed": seed or 42,
            "safety_tolerance": 2,
            "interval": 2,
            "output_format": "jpeg"
        }

        # 添加参考图片（最多8张）
        if input_reference_urls:
            for idx, img_url in enumerate(input_reference_urls[:8], start=1):
                if idx == 1:
                    payload["input_image"] = img_url
                else:
                    payload[f"input_image_{idx}"] = img_url

        logger.info(f"[DEBUG] Flux image generation request:")
        logger.info(f"  URL: {url}")
        logger.info(f"  Model: {model}")
        logger.info(f"  Prompt: {prompt[:100]}...")
        logger.info(f"  Size: {width}x{height}")
        logger.info(f"  Reference images: {len(input_reference_urls) if input_reference_urls else 0}")
        logger.info(f"  Steps: {steps}")
        logger.info(f"  Seed: {payload['seed']}")
        logger.info(f"[DEBUG] Using Flux API Key (前10字符): {self.flux_headers['Authorization'][:20]}...")

        try:
            async with httpx.AsyncClient(timeout=300.0) as client:
                response = await client.post(url, headers=self.flux_headers, json=payload)
                logger.info(f"[DEBUG] Flux API Response status: {response.status_code}")

                if response.status_code != 200:
                    logger.error(f"[DEBUG] Flux API Response content: {response.text}")

                response.raise_for_status()

                result = response.json()
                logger.info(f"========================================")
                logger.info(f"[FLUX API COMPLETE RESPONSE]")
                logger.info(f"Model: {model}")
                logger.info(f"Full Response: {result}")
                logger.info(f"========================================")

                return result
        except httpx.HTTPError as e:
            logger.error(f"Error generating Flux image: {str(e)}")
            if hasattr(e, 'response') and e.response:
                logger.error(f"Response content: {e.response.text}")
            raise

    async def generate_image(self, prompt: str, model: str = "nano-banana", size: str = "1:1", input_reference_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Generate single image using supported models

        支持的模型：
        - Nano Banana系列：nano-banana, nano-banana-pro, nano-banana-pro-2k, nano-banana-pro-4k
          使用POST /v1/images/generations端点

        - Flux系列：flux-kontext-pro, flux-kontext-max, bfl-flux-2-pro, bfl-flux-2-max, bfl-flux-2-flex
          使用POST /flux/v1/{model}端点（Flux原生API）

        Flux API文档：https://tuzi-api.apifox.cn/
        Nano Banana文档：https://tuzi-api.apifox.cn/343646955e0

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
        # 检测是否是Flux模型，如果是则使用Flux专用API
        if self._is_flux_model(model):
            logger.info(f"[INFO] Detected Flux model: {model}, using Flux native API")
            return await self.generate_image_flux(prompt, model, size, input_reference_urls)

        # Nano Banana模型，使用原有逻辑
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
