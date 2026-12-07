from decimal import Decimal

import pytest

from app.services.pricing_service import (
    calculate_booking_fare,
    calculate_suggested_fare,
    round_dzd,
)


def test_comfort_surcharge_adds_exact_25_percent_single_seat():
    breakdown = calculate_booking_fare(
        base_fare_dzd=Decimal("200"),
        seat_count=1,
        front_seat_comfort=True,
    )
    assert breakdown.base_fare_total_dzd == Decimal("200")
    assert breakdown.comfort_surcharge_dzd == Decimal("50")
    assert breakdown.total_fare_dzd == Decimal("250")


def test_comfort_surcharge_zero_when_not_selected():
    breakdown = calculate_booking_fare(
        base_fare_dzd=Decimal("180"),
        seat_count=2,
        front_seat_comfort=False,
    )
    assert breakdown.base_fare_total_dzd == Decimal("360")
    assert breakdown.comfort_surcharge_dzd == Decimal("0")
    assert breakdown.total_fare_dzd == Decimal("360")


def test_fare_rounding_half_up_to_nearest_dzd():
    # 150 * 0.25 = 37.5 -> rounds half up to 38 DZD
    breakdown = calculate_booking_fare(
        base_fare_dzd=Decimal("150"),
        seat_count=2,
        front_seat_comfort=True,
    )
    assert round_dzd(Decimal("37.5")) == Decimal("38")
    assert breakdown.base_fare_total_dzd == Decimal("300")
    assert breakdown.comfort_surcharge_dzd == Decimal("38")
    assert breakdown.total_fare_dzd == Decimal("338")


def test_invalid_pricing_inputs_raise_value_error():
    with pytest.raises(ValueError):
        calculate_booking_fare(Decimal("100"), seat_count=0, front_seat_comfort=False)
    with pytest.raises(ValueError):
        calculate_booking_fare(Decimal("0"), seat_count=1, front_seat_comfort=False)


def test_suggested_fare_from_fuel_config():
    sample_config = {
        "default_fuel_type": "essence_sans_plomb",
        "reference_shared_seats": 3,
        "wear_buffer_dzd_per_km": 1.5,
        "minimum_suggested_fare_dzd": 50,
        "fuels": {
            "essence_sans_plomb": {
                "label": "Essence Sans Plomb (Example)",
                "price_per_liter_dzd": 46.0,
                "avg_consumption_l_per_100km": 7.2,
            }
        },
    }
    # 50 km -> fuel = 50 * 0.072 * 46 = 165.6; wear = 75; total = 240.6; / 3 = 80.2 -> 80 DZD
    suggested, key, _label = calculate_suggested_fare(Decimal("50.00"), sample_config)
    assert key == "essence_sans_plomb"
    assert suggested == Decimal("80")

    # Very short trip respects minimum suggested fare
    min_suggested, _, _ = calculate_suggested_fare(Decimal("2.00"), sample_config)
    assert min_suggested == Decimal("50")
