"""
Digital humans management router
"""
from fastapi import APIRouter, Depends, HTTPException, status

from app.schemas.user import (
    CreateDigitalHumanRequest,
    DigitalHumanResponse,
)
from app.services import digital_human_service
from app.core.security import get_current_user

router = APIRouter()


@router.post("", response_model=DigitalHumanResponse, summary="Create digital human")
async def create_digital_human(
    request: CreateDigitalHumanRequest,
    current_user: dict = Depends(get_current_user)
):
    """Create a new digital human avatar"""
    digital_human = await digital_human_service.create_digital_human(
        user_id=current_user["id"],
        **request.model_dump()
    )
    return DigitalHumanResponse(**digital_human)


@router.get("", summary="Get digital humans list")
async def get_digital_humans(
    include_public: bool = True,
    current_user: dict = Depends(get_current_user)
):
    """Get list of user's digital humans and optionally public ones"""
    digital_humans = await digital_human_service.get_digital_humans(
        user_id=current_user["id"],
        include_public=include_public
    )
    return {"data": digital_humans}


@router.get("/{human_id}", response_model=DigitalHumanResponse, summary="Get digital human")
async def get_digital_human(
    human_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get details of a specific digital human"""
    digital_human = await digital_human_service.get_digital_human(
        human_id=human_id,
        user_id=current_user["id"]
    )
    if not digital_human:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Digital human not found"
        )
    return DigitalHumanResponse(**digital_human)


@router.delete("/{human_id}", summary="Delete digital human")
async def delete_digital_human(
    human_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a digital human"""
    await digital_human_service.delete_digital_human(
        human_id=human_id,
        user_id=current_user["id"]
    )
    return {"success": True, "message": "Digital human deleted"}
