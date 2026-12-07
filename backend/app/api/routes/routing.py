from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.routing import GeocodeResult, RouteEstimateRequest, RouteEstimateResponse
from app.services import pricing_service, routing_service

router = APIRouter(prefix="/routing", tags=["Routing & Pricing"])


@router.post(
    "/estimate",
    response_model=RouteEstimateResponse,
    summary="Calculate road distance via OSRM (cached with fallback) and suggest a base fare",
)
def estimate_route(
    payload: RouteEstimateRequest,
    db: Session = Depends(get_db),
) -> RouteEstimateResponse:
    return routing_service.estimate_route(
        db,
        payload.departure_lat,
        payload.departure_lon,
        payload.destination_lat,
        payload.destination_lon,
        fuel_type=payload.fuel_type,
    )


@router.get(
    "/locations",
    response_model=list[GeocodeResult],
    summary="Search preset Algerian campuses and municipalities with optional Nominatim lookup",
)
def search_locations(
    q: str = Query(default="", max_length=100),
    remote: bool = Query(default=False),
) -> list[GeocodeResult]:
    return routing_service.search_locations(q, include_remote=remote)


@router.get(
    "/fuel-config",
    summary="Inspect illustrative fuel price parameters used for suggested fares",
)
def get_fuel_config() -> dict:
    return pricing_service.load_fuel_prices()
