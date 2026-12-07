from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.booking import BookingCreate, BookingRead
from app.schemas.common import ErrorResponse
from app.services import booking_service

router = APIRouter(tags=["Bookings"])


@router.post(
    "/rides/{ride_id}/bookings",
    response_model=BookingRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        400: {"model": ErrorResponse},
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
    },
    summary="Request seats on a ride (seats are reserved upon driver acceptance)",
)
def request_booking(
    ride_id: UUID,
    payload: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    return booking_service.create_booking_request(db, ride_id, current_user, payload)


@router.get(
    "/bookings/me",
    response_model=list[BookingRead],
    responses={401: {"model": ErrorResponse}},
    summary="List the authenticated passenger's booking history",
)
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingRead]:
    return booking_service.list_my_bookings(db, current_user)


@router.get(
    "/rides/{ride_id}/bookings",
    response_model=list[BookingRead],
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
    },
    summary="List booking requests for an owned ride (driver only)",
)
def get_ride_bookings(
    ride_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingRead]:
    return booking_service.list_ride_bookings(db, ride_id, current_user)


@router.patch(
    "/bookings/{booking_id}/accept",
    response_model=BookingRead,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
    },
    summary="Accept a pending booking request atomically (driver only)",
)
def accept_booking(
    booking_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    return booking_service.accept_booking(db, booking_id, current_user)


@router.patch(
    "/bookings/{booking_id}/reject",
    response_model=BookingRead,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
    },
    summary="Reject a pending booking request (driver only)",
)
def reject_booking(
    booking_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    return booking_service.reject_booking(db, booking_id, current_user)


@router.patch(
    "/bookings/{booking_id}/cancel",
    response_model=BookingRead,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
    },
    summary="Cancel a booking as the passenger (restores seats once if accepted)",
)
def cancel_booking(
    booking_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    return booking_service.cancel_booking(db, booking_id, current_user)
