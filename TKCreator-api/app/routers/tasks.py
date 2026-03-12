from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional

from app.services.task_service import task_service
from app.core.security import get_current_user
from app.schemas.task import CreateTaskRequest, TaskResponse
from app.core.exceptions import AppException

router = APIRouter()

@router.post("/", response_model=TaskResponse)
async def create_task(
    request: CreateTaskRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new generation task (video or image)
    """
    import sys
    print(f"[DEBUG] Received request: task_type={request.task_type}, model={request.model}", file=sys.stderr)
    print(f"[DEBUG] Request input_params: {request.input_params}", file=sys.stderr)

    try:
        # Determine task type and route to appropriate service method
        if request.task_type in ["video_model", "one_click", "viral_clone"]:
            # Map frontend params to service params
            seconds = str(request.input_params.get("duration", "10"))
            aspect_ratio = request.input_params.get("aspect_ratio", "16:9")
            size = "1280x720" # Default
            if aspect_ratio == "9:16":
                size = "720x1280"
            elif aspect_ratio == "16:9":
                size = "1280x720"

            # Handle different image requirements for different models
            input_reference_urls = []
            start_frame_url = request.input_params.get("start_frame_url")
            end_frame_url = request.input_params.get("end_frame_url")
            reference_images = request.input_params.get("reference_images")  # List for veo3.1-components
            product_image_url = request.input_params.get("product_image_url")

            # Build input_reference_urls list based on model type
            # Handle veo3.1 and veo3.1-pro: start and end frames (optional)
            if start_frame_url or end_frame_url:
                # Add whichever frames are provided
                if start_frame_url:
                    input_reference_urls.append(start_frame_url)
                if end_frame_url:
                    input_reference_urls.append(end_frame_url)
            elif reference_images and isinstance(reference_images, list):
                # veo3.1-components: multiple reference images
                input_reference_urls = reference_images
            elif product_image_url:
                # Other models: single image
                input_reference_urls = [product_image_url]

            print(f"[DEBUG] Calling create_video_task with model={request.model}, input_reference_urls={input_reference_urls}", file=sys.stderr)
            task = await task_service.create_video_task(
                user_id=current_user["id"],
                prompt=request.input_params.get("prompt", ""),
                model=request.model,
                seconds=seconds,
                size=size,
                input_reference_urls=input_reference_urls if input_reference_urls else None
            )
            print(f"[DEBUG] Task created successfully: {task.get('id')}", file=sys.stderr)
            return task
            
        elif request.task_type == "image_model":
            size = request.input_params.get("size", "1:1")  # 修复：使用size而不是aspect_ratio
            quantity = request.input_params.get("quantity", 1)  # 获取生成数量

            # 调试日志：打印接收到的参数
            print(f"[DEBUG] Image task - size: {size}, quantity: {quantity}", file=sys.stderr)
            print(f"[DEBUG] All input_params: {request.input_params}", file=sys.stderr)

            task = await task_service.create_image_task(
                user_id=current_user["id"],
                prompt=request.input_params.get("prompt", ""),
                model=request.model,
                size=size,
                quantity=quantity,  # 传递quantity参数
                input_reference_urls=request.input_params.get("input_reference_urls")
            )
            return task
            
        else:
            raise HTTPException(status_code=400, detail="Invalid task type")

    except AppException:
        # Let AppException (including AIServiceException) propagate
        # They will be handled by the global exception handler
        raise
    except Exception as e:
        # Unexpected errors
        import logging
        logging.exception("Unexpected error in create_task")
        raise HTTPException(status_code=500, detail="创建任务失败，请稍后重试")

@router.get("/", response_model=dict)
async def get_tasks(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Get user's tasks
    """
    try:
        return await task_service.get_user_tasks(
            user_id=current_user["id"],
            page=page,
            limit=limit,
            status=status,
            task_type=task_type
        )
    except AppException:
        raise
    except Exception as e:
        import logging
        logging.exception("Unexpected error in get_tasks")
        raise HTTPException(status_code=500, detail="获取任务列表失败")

@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get task details and result
    """
    try:
        task = await task_service.get_task_status(task_id, current_user["id"])
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        return task
    except HTTPException:
        # Re-raise HTTPException (like 404)
        raise
    except AppException:
        raise
    except Exception as e:
        import logging
        logging.exception("Unexpected error in get_task")
        raise HTTPException(status_code=500, detail="获取任务状态失败")

@router.get("/{task_id}/status", response_model=dict)
async def get_task_status_endpoint(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get task status for polling (used by frontend)
    """
    try:
        task = await task_service.get_task_status(task_id, current_user["id"])
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # Return simplified status response for polling
        return {
            "id": task.get("id"),
            "status": task.get("status"),
            "progress": task.get("progress", 0),
            "output_urls": task.get("output_urls", []),
            "error_message": task.get("error_message")
        }
    except HTTPException:
        raise
    except AppException:
        raise
    except Exception as e:
        import logging
        logging.exception("Unexpected error in get_task_status")
        raise HTTPException(status_code=500, detail="获取任务状态失败")
