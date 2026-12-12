"""Integration tests for the exclusive Driver / Passenger role model.

An account is either a Driver or a Passenger. The API (not just the UI) must
enforce what each role may do, and switching roles must never orphan active
rides or bookings.
"""

from datetime import UTC, datetime, timedelta

import pytest

PASSWORD = "StrongPassword123!"


def _register(client, *, email: str, role: str) -> dict:
    resp = client.post(
        "/auth/register",
        json={
            "display_name": f"{role.title()} {email.split('@')[0]}",
            "email": email,
            "password": PASSWORD,
            "role": role.upper(),
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return {"user": data["user"], "headers": {"Authorization": f"Bearer {data['access_token']}"}}


def _ride_payload(days: int = 2, hour: int = 8, **overrides) -> dict:
    departure = (datetime.now(UTC) + timedelta(days=days)).replace(
        hour=hour, minute=0, second=0, microsecond=0
    )
    payload = {
        "departure_location": "Amizour",
        "destination_campus": "USTHB — Bab Ezzouar",
        "departure_at": departure.isoformat(),
        "initial_capacity": 3,
        "base_fare_dzd": "400",
        "comfort_available": True,
    }
    payload.update(overrides)
    return payload


def test_registered_role_is_exposed_and_exclusive(client):
    driver = _register(client, email="drv@example.dz", role="driver")
    passenger = _register(client, email="pax@example.dz", role="passenger")

    assert driver["user"]["role"] == "DRIVER"
    assert (driver["user"]["can_drive"], driver["user"]["can_ride"]) == (True, False)
    assert passenger["user"]["role"] == "PASSENGER"
    assert (passenger["user"]["can_drive"], passenger["user"]["can_ride"]) == (False, True)


def test_passenger_cannot_publish_a_ride(client):
    passenger = _register(client, email="pax@example.dz", role="passenger")

    resp = client.post("/rides", headers=passenger["headers"], json=_ride_payload())

    assert resp.status_code == 403
    assert resp.json()["detail"]["code"] == "driver_capability_disabled"


def test_driver_cannot_request_a_booking(client):
    driver = _register(client, email="drv@example.dz", role="driver")
    ride = client.post("/rides", headers=driver["headers"], json=_ride_payload())
    assert ride.status_code == 201, ride.text

    other_driver = _register(client, email="drv2@example.dz", role="driver")
    resp = client.post(
        f"/rides/{ride.json()['id']}/bookings",
        headers=other_driver["headers"],
        json={"seat_count": 1, "front_seat_comfort": False},
    )

    assert resp.status_code == 403
    assert resp.json()["detail"]["code"] == "passenger_capability_disabled"


def test_role_switch_is_blocked_while_driver_has_active_ride_then_allowed(client):
    driver = _register(client, email="drv@example.dz", role="driver")
    ride = client.post("/rides", headers=driver["headers"], json=_ride_payload())
    assert ride.status_code == 201

    blocked = client.patch("/users/me", headers=driver["headers"], json={"role": "PASSENGER"})
    assert blocked.status_code == 409
    assert blocked.json()["detail"]["code"] == "active_rides_prevent_role_switch"

    cancelled = client.delete(f"/rides/{ride.json()['id']}", headers=driver["headers"])
    assert cancelled.status_code in (200, 204)

    switched = client.patch("/users/me", headers=driver["headers"], json={"role": "PASSENGER"})
    assert switched.status_code == 200, switched.text
    assert switched.json()["role"] == "PASSENGER"
    assert switched.json()["can_drive"] is False


def test_role_switch_is_blocked_while_passenger_has_active_booking(client):
    driver = _register(client, email="drv@example.dz", role="driver")
    passenger = _register(client, email="pax@example.dz", role="passenger")
    ride = client.post("/rides", headers=driver["headers"], json=_ride_payload()).json()
    booking = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=passenger["headers"],
        json={"seat_count": 1, "front_seat_comfort": False},
    )
    assert booking.status_code == 201

    blocked = client.patch("/users/me", headers=passenger["headers"], json={"role": "DRIVER"})

    assert blocked.status_code == 409
    assert blocked.json()["detail"]["code"] == "active_bookings_prevent_role_switch"


def test_front_seat_comfort_adds_exactly_25_percent_once_per_booking(client):
    driver = _register(client, email="drv@example.dz", role="driver")
    passenger = _register(client, email="pax@example.dz", role="passenger")
    ride = client.post(
        "/rides", headers=driver["headers"], json=_ride_payload(base_fare_dzd="400")
    ).json()

    resp = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=passenger["headers"],
        json={"seat_count": 2, "front_seat_comfort": True},
    )

    assert resp.status_code == 201, resp.text
    body = resp.json()
    # 2 seats x 400 = 800, plus ONE front-seat surcharge of 25% of one base seat (100)
    assert float(body["base_fare_snapshot_dzd"]) == 800
    assert float(body["comfort_surcharge_snapshot_dzd"]) == 100
    assert float(body["total_fare_snapshot_dzd"]) == 900


@pytest.mark.parametrize("path", ["/auth/me", "/bookings/me", "/rides/me"])
def test_private_routes_require_authentication(client, path):
    assert client.get(path).status_code == 401
