from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.common import ErrorResponse
from app.schemas.user import UserPrivate, UserPublic, UserUpdate
from app.services import auth_service

router = APIRouter(prefix="/users", tags=["Users"])


@router.patch(
    "/me",
    response_model=UserPrivate,
    responses={401: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Update the authenticated student's own profile",
)
def update_my_profile(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserPrivate:
    return auth_service.update_current_user(db, current_user, payload)


@router.get(
    "/{user_id}",
    response_model=UserPublic,
    responses={404: {"model": ErrorResponse}},
    summary="Get a student's public profile",
)
def get_user_public_profile(user_id: UUID, db: Session = Depends(get_db)) -> UserPublic:
    user = auth_service.get_public_user(db, user_id)
    return UserPublic.model_validate(user)
