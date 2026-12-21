from decimal import Decimal

from pydantic import BaseModel, Field


class RouteEstimateRequest(BaseModel):
    departure_lat: float = Field(ge=-90.0, le=90.0)
    departure_lon: float = Field(ge=-180.0, le=180.0)
    destination_lat: float = Field(ge=-90.0, le=90.0)
    destination_lon: float = Field(ge=-180.0, le=180.0)
    fuel_type: str | None = None


class RouteEstimateResponse(BaseModel):
    distance_km: Decimal | None = None
    duration_min: int | None = None
    geometry_geojson: dict | None = None
    suggested_fare_dzd: Decimal | None = None
    fuel_type_used: str
    fuel_label: str
    formula_note: str
    disclaimer: str
    source: str
    fallback_used: bool = False
    warning: str | None = None


class GeocodeResult(BaseModel):
    name: str
    display_name: str
    lat: float = Field(ge=-90.0, le=90.0, allow_inf_nan=False)
    lon: float = Field(ge=-180.0, le=180.0, allow_inf_nan=False)
    source: str
