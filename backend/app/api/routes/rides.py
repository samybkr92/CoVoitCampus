from datetime import date, time
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.common import ErrorResponse, FareBreakdown
from app.schemas.ride import RideCreate, RideListResponse, RideRead, RideUpdate
from app.services import pricing_service, ride_service

router = APIRouter(prefix="/rides", tags=["Rides"])


@router.get(
    "",
    response_model=RideListResponse,
    summary="Search and filter available upcoming rides",
)
def list_rides(
    departure: str | None = Query(default=None, max_length=120),
    destination: str | None = Query(default=None, max_length=120),
    date_filter: date | None = Query(default=None, alias="date"),
    seats: int = Query(default=1, ge=1, le=8),
    time_from: time | None = Query(default=None),
    time_to: time | None = Query(default=None),
    max_price: Decimal | None = Query(default=None, gt=0),
    comfort_only: bool = Query(default=False),
    include_full: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> RideListResponse:
    return ride_service.search_rides(
        db,
        departure=departure,
        destination=destination,
        travel_date=date_filter,
        seats=seats,
        time_from=time_from,
        time_to=time_to,
        max_price=max_price,
        comfort_only=comfort_only,
        include_full=include_full,
        page=page,
        limit=limit,
    )


@router.get(
    "/me",
    response_model=list[RideRead],
    responses={401: {"model": ErrorResponse}},
    summary="List rides published by the authenticated driver",
)
def get_my_rides(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RideRead]:
    return ride_service.list_driver_rides(db, current_user)


@router.post(
    "",
    response_model=RideRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        400: {"model": ErrorResponse},
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
    },
    summary="Publish a new carpool ride (enforces 2-hour driver conflict rule)",
)
def create_ride(
    payload: RideCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RideRead:
    return ride_service.create_ride(db, current_user, payload)


@router.get(
    "/{ride_id}",
    response_model=RideRead,
    responses={404: {"model": ErrorResponse}},
    summary="Get full details and route geometry for a ride",
)
def get_ride(ride_id: UUID, db: Session = Depends(get_db)) -> RideRead:
    return ride_service.get_ride_detail(db, ride_id)


@router.get(
    "/{ride_id}/fare-preview",
    response_model=FareBreakdown,
    responses={404: {"model": ErrorResponse}},
    summary="Compute authoritative backend fare breakdown for a seat count and comfort choice",
)
def preview_ride_fare(
    ride_id: UUID,
    seats: int = Query(default=1, ge=1, le=8),
    front_seat_comfort: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> FareBreakdown:
    ride = ride_service.get_ride_detail(db, ride_id)
    effective_comfort = front_seat_comfort and ride.comfort_available
    return pricing_service.calculate_booking_fare(ride.base_fare_dzd, seats, effective_comfort)


@router.patch(
    "/{ride_id}",
    response_model=RideRead,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
    },
    summary="Update an owned ride",
)
def update_ride(
    ride_id: UUID,
    payload: RideUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RideRead:
    return ride_service.update_ride(db, ride_id, current_user, payload)


@router.delete(
    "/{ride_id}",
    response_model=RideRead,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
    },
    summary="Cancel an owned ride",
)
def cancel_ride(
    ride_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RideRead:
    return ride_service.cancel_ride(db, ride_id, current_user)
