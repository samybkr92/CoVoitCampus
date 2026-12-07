import json
from decimal import ROUND_HALF_UP, Decimal
from functools import lru_cache
from pathlib import Path

from app.core.config import get_settings
from app.schemas.common import FareBreakdown

COMFORT_SURCHARGE_RATE = Decimal("0.25")
DZD_QUANT = Decimal("1")


def round_dzd(amount: Decimal) -> Decimal:
    """Round DZD amounts consistently to the nearest whole dinar using ROUND_HALF_UP."""
    return amount.quantize(DZD_QUANT, rounding=ROUND_HALF_UP)


def calculate_booking_fare(
    base_fare_dzd: Decimal,
    seat_count: int,
    front_seat_comfort: bool,
) -> FareBreakdown:
    """
    Calculate the authoritative backend fare breakdown for a booking.

    - Base fare scales linearly with seat_count.
    - Front Seat Comfort adds +25% of one base seat fare (one front passenger seat in the car),
      rounded with ROUND_HALF_UP to whole DZD.
    """
    if seat_count < 1:
        raise ValueError("seat_count must be at least 1.")
    if base_fare_dzd <= Decimal("0"):
        raise ValueError("base_fare_dzd must be positive.")

    unit_base = Decimal(base_fare_dzd)
    base_total = round_dzd(unit_base * Decimal(seat_count))
    comfort_surcharge = (
        round_dzd(unit_base * COMFORT_SURCHARGE_RATE) if front_seat_comfort else Decimal("0")
    )
    total = base_total + comfort_surcharge

    return FareBreakdown(
        seat_count=seat_count,
        unit_base_fare_dzd=unit_base,
        base_fare_total_dzd=base_total,
        front_seat_comfort=front_seat_comfort,
        comfort_surcharge_dzd=comfort_surcharge,
        total_fare_dzd=total,
    )


@lru_cache
def load_fuel_prices(path_str: str | None = None) -> dict:
    path = Path(path_str or get_settings().fuel_prices_path)
    if not path.exists() and path.name == "fuel_prices.json":
        alt_path = path.with_name("prix_carburant.json")
        if alt_path.exists():
            path = alt_path
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def calculate_suggested_fare(
    distance_km: Decimal,
    fuel_config: dict,
    fuel_type: str | None = None,
) -> tuple[Decimal, str, str]:
    """
    Compute a suggested per-seat base fare in DZD from road distance and prix_carburant.json.
    Returns (suggested_fare_dzd, fuel_type_used, fuel_label).
    """
    fuels = fuel_config.get("fuels", {})
    chosen_key = fuel_type if fuel_type in fuels else fuel_config.get("default_fuel_type")
    if chosen_key not in fuels:
        chosen_key = next(iter(fuels))

    fuel = fuels[chosen_key]
    price_per_liter = Decimal(str(fuel["price_per_liter_dzd"]))
    consumption_per_100km = Decimal(str(fuel["avg_consumption_l_per_100km"]))
    wear_per_km = Decimal(str(fuel_config.get("wear_buffer_dzd_per_km", "1.5")))
    ref_seats = Decimal(str(fuel_config.get("reference_shared_seats", 3)))
    min_fare = Decimal(str(fuel_config.get("minimum_suggested_fare_dzd", 50)))

    fuel_cost = distance_km * (consumption_per_100km / Decimal("100")) * price_per_liter
    total_trip_cost = fuel_cost + (wear_per_km * distance_km)
    suggested = round_dzd(total_trip_cost / ref_seats)
    if suggested < min_fare:
        suggested = round_dzd(min_fare)

    return suggested, chosen_key, str(fuel["label"])
