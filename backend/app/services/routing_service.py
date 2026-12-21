import json
import logging
import math
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from functools import lru_cache
from pathlib import Path

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.route_cache import RouteCache
from app.schemas.routing import GeocodeResult, RouteEstimateResponse
from app.services.pricing_service import calculate_suggested_fare, load_fuel_prices

logger = logging.getLogger(__name__)


@lru_cache
def load_preset_locations(path_str: str | None = None) -> dict:
    path = Path(path_str or get_settings().locations_path)
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _route_cache_key(dep_lat: float, dep_lon: float, dst_lat: float, dst_lon: float) -> str:
    return f"{dep_lat:.4f},{dep_lon:.4f}->{dst_lat:.4f},{dst_lon:.4f}"


def estimate_route(
    db: Session,
    dep_lat: float,
    dep_lon: float,
    dst_lat: float,
    dst_lon: float,
    fuel_type: str | None = None,
) -> RouteEstimateResponse:
    settings = get_settings()
    fuel_config = load_fuel_prices(settings.fuel_prices_path)
    now = datetime.now(UTC)
    cache_key = _route_cache_key(dep_lat, dep_lon, dst_lat, dst_lon)

    cached = db.scalar(select(RouteCache).where(RouteCache.cache_key == cache_key))
    if cached is not None and not cached.is_expired(now):
        suggested, fuel_used, fuel_label = calculate_suggested_fare(
            cached.distance_km, fuel_config, fuel_type
        )
        return RouteEstimateResponse(
            distance_km=cached.distance_km,
            duration_min=cached.duration_min,
            geometry_geojson=cached.geometry_geojson,
            suggested_fare_dzd=suggested,
            fuel_type_used=fuel_used,
            fuel_label=fuel_label,
            formula_note=str(fuel_config.get("formula_description", "")),
            disclaimer=str(fuel_config.get("_notice", "")),
            source="cache",
            fallback_used=False,
        )

    osrm_url = (
        f"{settings.osrm_base_url.rstrip('/')}/route/v1/driving/"
        f"{dep_lon},{dep_lat};{dst_lon},{dst_lat}"
        "?overview=full&geometries=geojson"
    )
    try:
        with httpx.Client(timeout=settings.routing_timeout_seconds) as client:
            resp = client.get(
                osrm_url,
                headers={"User-Agent": "CoVoitCampus-UniversityProject/1.0"},
            )
            resp.raise_for_status()
            payload = resp.json()

        routes = payload.get("routes") or []
        if payload.get("code") != "Ok" or not routes:
            raise ValueError(f"OSRM returned no valid route: {payload.get('code')}")

        best = routes[0]
        distance_km = (Decimal(str(best["distance"])) / Decimal("1000")).quantize(Decimal("0.01"))
        duration_min = max(1, round(float(best["duration"]) / 60.0))
        geometry = best.get("geometry")

        expires_at = now + timedelta(hours=settings.route_cache_ttl_hours)
        if cached is None:
            cached = RouteCache(
                cache_key=cache_key,
                distance_km=distance_km,
                duration_min=duration_min,
                geometry_geojson=geometry,
                expires_at=expires_at,
            )
            db.add(cached)
        else:
            cached.distance_km = distance_km
            cached.duration_min = duration_min
            cached.geometry_geojson = geometry
            cached.expires_at = expires_at
        db.commit()

        suggested, fuel_used, fuel_label = calculate_suggested_fare(
            distance_km, fuel_config, fuel_type
        )
        return RouteEstimateResponse(
            distance_km=distance_km,
            duration_min=duration_min,
            geometry_geojson=geometry,
            suggested_fare_dzd=suggested,
            fuel_type_used=fuel_used,
            fuel_label=fuel_label,
            formula_note=str(fuel_config.get("formula_description", "")),
            disclaimer=str(fuel_config.get("_notice", "")),
            source="osrm",
            fallback_used=False,
        )
    except Exception as exc:
        db.rollback()
        logger.warning("OSRM route lookup failed (%s); returning graceful fallback.", exc)
        default_key = fuel_type or fuel_config.get("default_fuel_type", "essence_sans_plomb")
        fuels = fuel_config.get("fuels", {})
        if default_key not in fuels:
            default_key = next(iter(fuels))
        return RouteEstimateResponse(
            distance_km=None,
            duration_min=None,
            geometry_geojson=None,
            suggested_fare_dzd=None,
            fuel_type_used=default_key,
            fuel_label=str(fuels[default_key]["label"]),
            formula_note=str(fuel_config.get("formula_description", "")),
            disclaimer=str(fuel_config.get("_notice", "")),
            source="fallback",
            fallback_used=True,
            warning=(
                "OSRM road routing is currently unavailable or timed out. "
                "You can still publish your ride and set the base fare manually."
            ),
        )


def get_cached_route_geometry(
    db: Session,
    dep_lat: float | None,
    dep_lon: float | None,
    dst_lat: float | None,
    dst_lon: float | None,
) -> dict | None:
    if dep_lat is None or dep_lon is None or dst_lat is None or dst_lon is None:
        return None
    cache_key = _route_cache_key(dep_lat, dep_lon, dst_lat, dst_lon)
    cached = db.scalar(select(RouteCache).where(RouteCache.cache_key == cache_key))
    if cached is None or cached.is_expired(datetime.now(UTC)):
        return None
    return cached.geometry_geojson


def _parse_coordinate(value: object, *, min_value: float, max_value: float, name: str) -> float:
    if isinstance(value, bool):
        raise ValueError(f"Invalid Nominatim {name}: boolean value")
    coord = float(value)
    if not math.isfinite(coord) or not (min_value <= coord <= max_value):
        raise ValueError(f"Nominatim {name} out of range: {coord}")
    return coord


def search_locations(query: str, include_remote: bool = False) -> list[GeocodeResult]:
    locations = load_preset_locations(get_settings().locations_path)
    q = query.strip().lower()
    results: list[GeocodeResult] = []

    for campus in locations.get("campuses", []):
        haystack = f"{campus['name']} {campus['city']}".lower()
        if not q or q in haystack:
            results.append(
                GeocodeResult(
                    name=campus["name"],
                    display_name=f"{campus['name']} ({campus['city']})",
                    lat=campus["lat"],
                    lon=campus["lon"],
                    source="preset_campus",
                )
            )

    for muni in locations.get("municipalities", []):
        haystack = f"{muni['name']} {muni['wilaya']}".lower()
        if not q or q in haystack:
            results.append(
                GeocodeResult(
                    name=muni["name"],
                    display_name=f"{muni['name']}, {muni['wilaya']}",
                    lat=muni["lat"],
                    lon=muni["lon"],
                    source="preset_municipality",
                )
            )

    if include_remote and len(q) >= 3 and len(results) < 3:
        settings = get_settings()
        try:
            with httpx.Client(timeout=min(settings.routing_timeout_seconds, 3.0)) as client:
                resp = client.get(
                    f"{settings.nominatim_base_url.rstrip('/')}/search",
                    params={"q": query.strip(), "countrycodes": "dz", "format": "json", "limit": 4},
                    headers={"User-Agent": "CoVoitCampus-UniversityProject/1.0"},
                )
                resp.raise_for_status()
                payload = resp.json()
                if not isinstance(payload, list):
                    raise ValueError("Nominatim response must be a JSON list")

                remote_results: list[GeocodeResult] = []
                for item in payload:
                    if not isinstance(item, dict):
                        raise ValueError("Nominatim item must be a JSON object")
                    display_name = item.get("display_name")
                    if not isinstance(display_name, str) or not display_name.strip():
                        raise ValueError("Nominatim item missing valid display_name")
                    lat = _parse_coordinate(
                        item["lat"], min_value=-90.0, max_value=90.0, name="lat"
                    )
                    lon = _parse_coordinate(
                        item["lon"], min_value=-180.0, max_value=180.0, name="lon"
                    )
                    raw_name = item.get("name")
                    name = (
                        raw_name.strip()
                        if isinstance(raw_name, str) and raw_name.strip()
                        else display_name.split(",")[0].strip()
                    )
                    remote_results.append(
                        GeocodeResult(
                            name=name,
                            display_name=display_name,
                            lat=lat,
                            lon=lon,
                            source="nominatim",
                        )
                    )
                results.extend(remote_results)
        except Exception as exc:
            logger.warning("Nominatim lookup failed (%s); returning preset results only.", exc)

    return results[:12]
