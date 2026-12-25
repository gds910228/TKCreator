from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class CreateVideoTaskRequest(BaseModel):
    prompt: str
    model: str = "sora-2"
    seconds: str = "10"
    size: str = "1280x720"
    input_reference_url: Optional[str] = None

class CreateImageTaskRequest(BaseModel):
    prompt: str
    model: str = "nano-banana"  # Default to nano-banana (supports: nano-banana, nano-banana-pro, flux-pro, flux-schnell, etc.)
    size: str = "1:1"
    input_reference_urls: Optional[List[str]] = None

class TaskInputParams(BaseModel):
    prompt: Optional[str] = None
    seconds: Optional[str] = None
    size: Optional[str] = None
    input_reference_url: Optional[str] = None
    input_reference_urls: Optional[List[str]] = None
    quantity: Optional[int] = None  # 添加生成数量参数
    # Add other fields as needed to match frontend
    duration: Optional[str] = None # frontend sends duration
    aspect_ratio: Optional[str] = None # frontend sends aspect_ratio

class CreateTaskRequest(BaseModel):
    task_type: str
    model: str
    input_params: Dict[str, Any] # Allow flexible dict or use TaskInputParams

class TaskResponse(BaseModel):
    id: str
    user_id: str
    task_type: str
    model: str
    status: str
    input_params: Dict[str, Any]
    output_urls: Optional[List[str]] = None
    progress: int = 0
    created_at: str
    updated_at: Optional[str] = None
    completed_at: Optional[str] = None
    # Fields the front-end reads back from the task row.
    channel: Optional[str] = None
    credits_cost: Optional[int] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    thumbnail_urls: Optional[List[str]] = None
    started_at: Optional[str] = None
    external_task_id: Optional[str] = None
