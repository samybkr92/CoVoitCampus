from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.common import ErrorResponse, MessageResponse
from app.schemas.user import UserPrivate
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Register a new student account",
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.register_user(db, payload)


@router.post(
    "/login",
    response_model=TokenResponse,
    responses={401: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Authenticate and receive a JWT access token",
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.login_user(db, payload)


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Sign out (stateless JWT client acknowledgment)",
)
def logout() -> MessageResponse:
    return MessageResponse(message="Signed out successfully.")


@router.get(
    "/me",
    response_model=UserPrivate,
    responses={401: {"model": ErrorResponse}},
    summary="Get the authenticated user's profile",
)
def get_me(current_user: User = Depends(get_current_user)) -> UserPrivate:
    return UserPrivate.model_validate(current_user)
