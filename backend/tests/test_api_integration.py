from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.main import app
from app.models.route_cache import RouteCache
from app.services.routing_service import _route_cache_key, get_cached_route_geometry


def _register_and_headers(
    client,
    *,
    name: str,
    email: str,
    can_drive: bool = True,
    can_ride: bool = False,
) -> tuple[dict, str]:
    resp = client.post(
        "/auth/register",
        json={
            "display_name": name,
            "email": email,
            "password": "StrongPassword123!",
            "university": "USTHB — Bab Ezzouar",
            "usual_departure_municipality": "Rouiba",
            "can_drive": can_drive,
            "can_ride": can_ride,
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    headers = {"Authorization": f"Bearer {data['access_token']}"}
    return data["user"], headers


def test_health_and_auth_ownership_isolation(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    # Unauthenticated private access fails with 401
    assert client.get("/auth/me").status_code == 401
    assert client.get("/bookings/me").status_code == 401

    user_a, headers_a = _register_and_headers(
        client, name="Amine Driver", email="amine@example.dz", can_drive=True, can_ride=False
    )
    user_b, headers_b = _register_and_headers(
        client, name="Nadia Student", email="nadia@example.dz", can_drive=False, can_ride=True
    )

    # Mutual-exclusion invariant: an account cannot register as both Driver and Passenger
    dual_reg = client.post(
        "/auth/register",
        json={
            "display_name": "Dual Rejected",
            "email": "dual@example.dz",
            "password": "StrongPassword123!",
            "can_drive": True,
            "can_ride": True,
        },
    )
    assert dual_reg.status_code == 422

    # Mutual-exclusion invariant: an account cannot update profile to both Driver and Passenger
    dual_patch = client.patch(
        "/users/me",
        headers=headers_b,
        json={"can_drive": True, "can_ride": True},
    )
    assert dual_patch.status_code == 422

    # Public profile must never expose email or password hash
    pub = client.get(f"/users/{user_a['id']}")
    assert pub.status_code == 200
    pub_json = pub.json()
    assert pub_json["display_name"] == "Amine Driver"
    assert "email" not in pub_json
    assert "password_hash" not in pub_json

    # Profile update affects only self
    patch_resp = client.patch(
        "/users/me",
        headers=headers_b,
        json={"bio": "Bio updated safely"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["bio"] == "Bio updated safely"


def test_ride_creation_filtered_search_and_two_hour_conflict(client):
    _driver, driver_headers = _register_and_headers(
        client, name="Karim Driver", email="karim@example.dz", can_drive=True, can_ride=False
    )
    _other, other_headers = _register_and_headers(
        client, name="Salma Other", email="salma@example.dz", can_drive=False, can_ride=True
    )

    departure_time = (datetime.now(UTC) + timedelta(days=2)).replace(
        hour=8, minute=0, second=0, microsecond=0
    )

    # Mock OSRM timeout to verify graceful fallback during ride creation
    with patch("app.services.routing_service.httpx.Client") as mock_http:
        mock_http.return_value.__enter__.return_value.get.side_effect = httpx.TimeoutException(
            "OSRM timed out"
        )
        r1 = client.post(
            "/rides",
            headers=driver_headers,
            json={
                "departure_location": "Rouiba",
                "departure_lat": 36.7383,
                "departure_lon": 3.2808,
                "destination_campus": "USTHB — Bab Ezzouar",
                "destination_lat": 36.7118,
                "destination_lon": 3.1806,
                "departure_at": departure_time.isoformat(),
                "initial_capacity": 3,
                "base_fare_dzd": "200",
                "comfort_available": True,
            },
        )
    assert r1.status_code == 201, r1.text
    ride1 = r1.json()
    assert ride1["distance_km"] is None  # OSRM fallback preserved publication
    assert ride1["comfort_surcharge_preview_dzd"] == "50"

    # Attempt to publish a second ride 1 hour later -> 409 Conflict
    r_conflict = client.post(
        "/rides",
        headers=driver_headers,
        json={
            "departure_location": "Réghaïa",
            "destination_campus": "USTHB — Bab Ezzouar",
            "departure_at": (departure_time + timedelta(hours=1)).isoformat(),
            "initial_capacity": 2,
            "base_fare_dzd": "150",
            "comfort_available": False,
        },
    )
    assert r_conflict.status_code == 409
    assert r_conflict.json()["detail"]["code"] == "driver_schedule_conflict"

    # Publish 2.5 hours later -> 201 Created
    r2 = client.post(
        "/rides",
        headers=driver_headers,
        json={
            "departure_location": "Boufarik",
            "destination_campus": "Université de Blida 1 — Soumaa",
            "departure_at": (departure_time + timedelta(hours=2, minutes=30)).isoformat(),
            "initial_capacity": 2,
            "base_fare_dzd": "120",
            "comfort_available": False,
        },
    )
    assert r2.status_code == 201

    # Filtered search matches Rouiba + comfort_only
    search = client.get(
        "/rides",
        params={"departure": "Rouiba", "comfort_only": True, "max_price": "250"},
    )
    assert search.status_code == 200
    items = search.json()["items"]
    assert len(items) == 1
    assert items[0]["id"] == ride1["id"]

    # Non-owner cannot cancel driver's ride -> 403
    forbid_del = client.delete(f"/rides/{ride1['id']}", headers=other_headers)
    assert forbid_del.status_code == 403


def test_atomic_booking_prevents_overbooking_and_duplicate_seat_restoration(client):
    _driver, driver_headers = _register_and_headers(
        client, name="Driver One", email="driver1@example.dz", can_drive=True, can_ride=False
    )
    _p1, p1_headers = _register_and_headers(
        client, name="Passenger One", email="p1@example.dz", can_drive=False, can_ride=True
    )
    _p2, p2_headers = _register_and_headers(
        client, name="Passenger Two", email="p2@example.dz", can_drive=False, can_ride=True
    )

    departure_time = (datetime.now(UTC) + timedelta(days=3)).replace(
        hour=9, minute=0, second=0, microsecond=0
    )
    ride_resp = client.post(
        "/rides",
        headers=driver_headers,
        json={
            "departure_location": "El Kseur",
            "destination_campus": "Université de Béjaïa — Campus Amizour",
            "departure_at": departure_time.isoformat(),
            "initial_capacity": 1,
            "base_fare_dzd": "200",
            "comfort_available": True,
        },
    )
    assert ride_resp.status_code == 201
    ride_id = ride_resp.json()["id"]

    # Two passengers both request the single available seat
    b1_resp = client.post(
        f"/rides/{ride_id}/bookings",
        headers=p1_headers,
        json={"seat_count": 1, "front_seat_comfort": True},
    )
    b2_resp = client.post(
        f"/rides/{ride_id}/bookings",
        headers=p2_headers,
        json={"seat_count": 1, "front_seat_comfort": False},
    )
    assert b1_resp.status_code == 201
    assert b2_resp.status_code == 201
    b1 = b1_resp.json()
    b2 = b2_resp.json()
    assert b1["total_fare_snapshot_dzd"] == "250.00" or b1["total_fare_snapshot_dzd"] == "250"

    # Non-owner cannot accept booking -> 403
    assert client.patch(f"/bookings/{b1['id']}/accept", headers=p2_headers).status_code == 403

    # Driver accepts b1 -> 200, ride becomes FULL with 0 seats remaining
    acc1 = client.patch(f"/bookings/{b1['id']}/accept", headers=driver_headers)
    assert acc1.status_code == 200
    assert acc1.json()["status"] == "ACCEPTED"

    ride_after = client.get(f"/rides/{ride_id}").json()
    assert ride_after["available_seats"] == 0
    assert ride_after["status"] == "FULL"

    # Driver tries to accept competing b2 -> 409 Conflict (overbooking prevented!)
    acc2 = client.patch(f"/bookings/{b2['id']}/accept", headers=driver_headers)
    assert acc2.status_code == 409

    # Passenger 1 cancels accepted booking -> seat restored exactly once
    cancel1 = client.patch(f"/bookings/{b1['id']}/cancel", headers=p1_headers)
    assert cancel1.status_code == 200
    assert cancel1.json()["status"] == "CANCELLED"

    ride_restored = client.get(f"/rides/{ride_id}").json()
    assert ride_restored["available_seats"] == 1
    assert ride_restored["status"] == "PUBLISHED"

    # Repeated cancellation must fail with 409 and never double-restore seats
    cancel_repeat = client.patch(f"/bookings/{b1['id']}/cancel", headers=p1_headers)
    assert cancel_repeat.status_code == 409
    assert client.get(f"/rides/{ride_id}").json()["available_seats"] == 1


def test_concurrent_accept_requests_never_overbook(tmp_path):
    db_file = tmp_path / "concurrent_test.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.execute("PRAGMA busy_timeout=5000;")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    LocalSession = sessionmaker(bind=engine, autocommit=False, autoflush=False)

    def override_get_db():
        db = LocalSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as c:
            _d, d_headers = _register_and_headers(
                c, name="Conc Driver", email="cd@example.dz", can_drive=True, can_ride=False
            )
            _p1, p1_headers = _register_and_headers(
                c, name="Conc P1", email="cp1@example.dz", can_drive=False, can_ride=True
            )
            _p2, p2_headers = _register_and_headers(
                c, name="Conc P2", email="cp2@example.dz", can_drive=False, can_ride=True
            )

            dep = (datetime.now(UTC) + timedelta(days=4)).isoformat()
            ride = c.post(
                "/rides",
                headers=d_headers,
                json={
                    "departure_location": "Rouiba",
                    "destination_campus": "USTHB — Bab Ezzouar",
                    "departure_at": dep,
                    "initial_capacity": 1,
                    "base_fare_dzd": "150",
                    "comfort_available": False,
                },
            ).json()

            b1 = c.post(
                f"/rides/{ride['id']}/bookings",
                headers=p1_headers,
                json={"seat_count": 1, "front_seat_comfort": False},
            ).json()
            b2 = c.post(
                f"/rides/{ride['id']}/bookings",
                headers=p2_headers,
                json={"seat_count": 1, "front_seat_comfort": False},
            ).json()

            def accept_one(booking_id: str) -> int:
                with TestClient(app) as tc:
                    return tc.patch(f"/bookings/{booking_id}/accept", headers=d_headers).status_code

            with ThreadPoolExecutor(max_workers=2) as pool:
                statuses = list(pool.map(accept_one, [b1["id"], b2["id"]]))

            assert sorted(statuses) == [200, 409]
            assert c.get(f"/rides/{ride['id']}").json()["available_seats"] == 0
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)


def test_routing_cache_hit_and_fallback(client):
    payload = {
        "departure_lat": 36.7383,
        "departure_lon": 3.2808,
        "destination_lat": 36.7118,
        "destination_lon": 3.1806,
        "fuel_type": "essence_sans_plomb",
    }
    mock_osrm_json = {
        "code": "Ok",
        "routes": [
            {
                "distance": 12450,
                "duration": 960,
                "geometry": {
                    "type": "LineString",
                    "coordinates": [[3.2808, 36.7383], [3.1806, 36.7118]],
                },
            }
        ],
    }

    with patch("app.services.routing_service.httpx.Client") as mock_http:
        mock_resp = mock_http.return_value.__enter__.return_value.get.return_value
        mock_resp.json.return_value = mock_osrm_json
        r_live = client.post("/routing/estimate", json=payload)

    assert r_live.status_code == 200
    data_live = r_live.json()
    assert data_live["source"] == "osrm"
    assert data_live["fallback_used"] is False
    assert data_live["distance_km"] == "12.45"
    assert data_live["duration_min"] == 16
    assert data_live["suggested_fare_dzd"] is not None

    # Second identical lookup must be served directly from PostgreSQL/SQLite route_cache
    with patch("app.services.routing_service.httpx.Client") as mock_http_cached:
        mock_http_cached.return_value.__enter__.return_value.get.side_effect = AssertionError(
            "OSRM should not be called on cache hit"
        )
        r_cached = client.post("/routing/estimate", json=payload)

    assert r_cached.status_code == 200
    assert r_cached.json()["source"] == "cache"
    assert r_cached.json()["distance_km"] == "12.45"

    # Uncached coordinates under OSRM outage return graceful fallback (200 + warning)
    with patch("app.services.routing_service.httpx.Client") as mock_http_fail:
        mock_http_fail.return_value.__enter__.return_value.get.side_effect = httpx.TimeoutException(
            "Timeout"
        )
        r_fallback = client.post(
            "/routing/estimate",
            json={
                "departure_lat": 36.5741,
                "departure_lon": 2.9121,
                "destination_lat": 36.5045,
                "destination_lon": 2.8781,
            },
        )

    assert r_fallback.status_code == 200
    assert r_fallback.json()["fallback_used"] is True
    assert r_fallback.json()["warning"]


def test_rbac_errors_reject_edit_and_ride_cancel_cascade(client):
    _driver, driver_headers = _register_and_headers(
        client, name="Owner Driver", email="owner@example.dz", can_drive=True, can_ride=False
    )
    _other_driver, other_driver_headers = _register_and_headers(
        client, name="Second Driver", email="driver2@example.dz", can_drive=True, can_ride=False
    )
    _passenger_only, pass_headers = _register_and_headers(
        client, name="Passenger Only", email="passonly@example.dz", can_drive=False, can_ride=True
    )

    # Duplicate email registration -> 409, invalid password login -> 401
    dup_reg = client.post(
        "/auth/register",
        json={
            "display_name": "Dup",
            "email": "owner@example.dz",
            "password": "StrongPassword123!",
        },
    )
    assert dup_reg.status_code == 409

    bad_login = client.post(
        "/auth/login",
        json={"email": "owner@example.dz", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    dep = (datetime.now(UTC) + timedelta(days=5)).replace(
        hour=8, minute=30, second=0, microsecond=0
    )
    # Account without driver capability cannot publish -> 403
    forbid_pub = client.post(
        "/rides",
        headers=pass_headers,
        json={
            "departure_location": "Blida",
            "destination_campus": "USTHB — Bab Ezzouar",
            "departure_at": dep.isoformat(),
            "initial_capacity": 3,
            "base_fare_dzd": "200",
        },
    )
    assert forbid_pub.status_code == 403

    ride = client.post(
        "/rides",
        headers=driver_headers,
        json={
            "departure_location": "Boumerdès",
            "destination_campus": "USTHB — Bab Ezzouar",
            "departure_at": dep.isoformat(),
            "initial_capacity": 2,
            "base_fare_dzd": "200",
            "comfort_available": True,
        },
    ).json()

    # Driver cannot book another driver's ride either -> 403 passenger_capability_disabled
    driver_book = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=other_driver_headers,
        json={"seat_count": 1},
    )
    assert driver_book.status_code == 403
    assert driver_book.json()["detail"]["code"] == "passenger_capability_disabled"

    # Driver cannot book own ride -> 403 or 400
    own_book = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=driver_headers,
        json={"seat_count": 1},
    )
    assert own_book.status_code == 403

    # Passenger creates booking -> duplicate request returns 409
    b1 = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=pass_headers,
        json={"seat_count": 1, "front_seat_comfort": True},
    )
    assert b1.status_code == 201
    b_dup = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=pass_headers,
        json={"seat_count": 1},
    )
    assert b_dup.status_code == 409

    # Reject booking -> terminal REJECTED cannot later be accepted -> 409
    rej = client.patch(f"/bookings/{b1.json()['id']}/reject", headers=driver_headers)
    assert rej.status_code == 200
    assert rej.json()["status"] == "REJECTED"
    assert (
        client.patch(f"/bookings/{b1.json()['id']}/accept", headers=driver_headers).status_code
        == 409
    )

    # Passenger submits new booking after rejection, then driver edits notes & cancels ride
    b2 = client.post(
        f"/rides/{ride['id']}/bookings",
        headers=pass_headers,
        json={"seat_count": 1, "front_seat_comfort": False},
    )
    assert b2.status_code == 201

    edited = client.patch(
        f"/rides/{ride['id']}",
        headers=driver_headers,
        json={"notes": "Updated pickup point near central station", "initial_capacity": 3},
    )
    assert edited.status_code == 200
    assert edited.json()["available_seats"] == 3

    cancelled_ride = client.delete(f"/rides/{ride['id']}", headers=driver_headers)
    assert cancelled_ride.status_code == 200
    assert cancelled_ride.json()["status"] == "CANCELLED"

    # Active pending booking must cascade cleanly to CANCELLED
    my_bookings = client.get("/bookings/me", headers=pass_headers).json()
    b2_latest = next(item for item in my_bookings if item["id"] == b2.json()["id"])
    assert b2_latest["status"] == "CANCELLED"


def test_route_cache_expiration_and_ride_detail_refresh(client, db_session):
    _driver, driver_headers = _register_and_headers(
        client, name="Cache Driver", email="cache_driver@example.dz", can_drive=True, can_ride=False
    )
    dep_lat, dep_lon = 36.7383, 3.2808
    dst_lat, dst_lon = 36.7118, 3.1806
    cache_key = _route_cache_key(dep_lat, dep_lon, dst_lat, dst_lon)
    stale_geometry = {
        "type": "LineString",
        "coordinates": [[3.2808, 36.7383], [3.2000, 36.7200], [3.1806, 36.7118]],
    }
    fresh_geometry = {
        "type": "LineString",
        "coordinates": [[3.2808, 36.7383], [3.1806, 36.7118]],
    }

    now = datetime.now(UTC)
    settings = get_settings()
    assert settings.route_cache_ttl_hours == 168

    # Valid (non-expired) cache entry is returned directly
    cache_entry = RouteCache(
        cache_key=cache_key,
        distance_km=Decimal("11.10"),
        duration_min=14,
        geometry_geojson=stale_geometry,
        expires_at=now + timedelta(hours=settings.route_cache_ttl_hours),
    )
    db_session.add(cache_entry)
    db_session.commit()

    assert get_cached_route_geometry(db_session, dep_lat, dep_lon, dst_lat, dst_lon) == (
        stale_geometry
    )

    departure_time = (now + timedelta(days=2)).replace(hour=8, minute=0, second=0, microsecond=0)
    with patch("app.services.routing_service.httpx.Client") as mock_http:
        mock_http.return_value.__enter__.return_value.get.side_effect = AssertionError(
            "OSRM should not be called while cache entry is valid"
        )
        create_resp = client.post(
            "/rides",
            headers=driver_headers,
            json={
                "departure_location": "Rouiba",
                "departure_lat": dep_lat,
                "departure_lon": dep_lon,
                "destination_campus": "USTHB — Bab Ezzouar",
                "destination_lat": dst_lat,
                "destination_lon": dst_lon,
                "departure_at": departure_time.isoformat(),
                "initial_capacity": 3,
                "base_fare_dzd": "200",
                "comfort_available": False,
            },
        )
    assert create_resp.status_code == 201, create_resp.text
    ride_id = create_resp.json()["id"]

    with patch("app.services.routing_service.httpx.Client") as mock_http_hit:
        mock_http_hit.return_value.__enter__.return_value.get.side_effect = AssertionError(
            "OSRM should not be called on valid ride detail cache hit"
        )
        detail_hit = client.get(f"/rides/{ride_id}")
    assert detail_hit.status_code == 200
    assert detail_hit.json()["route_geometry"] == stale_geometry

    # Expire the cache entry -> helper returns None and ride detail refreshes via OSRM
    cache_entry.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.commit()

    assert get_cached_route_geometry(db_session, dep_lat, dep_lon, dst_lat, dst_lon) is None

    mock_osrm_json = {
        "code": "Ok",
        "routes": [
            {
                "distance": 13500,
                "duration": 1080,
                "geometry": fresh_geometry,
            }
        ],
    }
    before_refresh = datetime.now(UTC)
    with patch("app.services.routing_service.httpx.Client") as mock_http_refresh:
        mock_resp = mock_http_refresh.return_value.__enter__.return_value.get.return_value
        mock_resp.json.return_value = mock_osrm_json
        detail_refreshed = client.get(f"/rides/{ride_id}")
        assert mock_http_refresh.return_value.__enter__.return_value.get.call_count == 1

    assert detail_refreshed.status_code == 200
    assert detail_refreshed.json()["route_geometry"] == fresh_geometry

    db_session.expire_all()
    updated_cache = db_session.scalar(select(RouteCache).where(RouteCache.cache_key == cache_key))
    assert updated_cache is not None
    assert updated_cache.geometry_geojson == fresh_geometry
    assert updated_cache.distance_km == Decimal("13.50")
    assert updated_cache.duration_min == 18
    assert not updated_cache.is_expired(before_refresh)
    refreshed_exp = (
        updated_cache.expires_at.replace(tzinfo=UTC)
        if updated_cache.expires_at.tzinfo is None
        else updated_cache.expires_at
    )
    assert refreshed_exp >= before_refresh + timedelta(hours=settings.route_cache_ttl_hours - 1)

    # Subsequent ride detail request hits the refreshed cache without calling OSRM
    with patch("app.services.routing_service.httpx.Client") as mock_http_after:
        mock_http_after.return_value.__enter__.return_value.get.side_effect = AssertionError(
            "OSRM should not be called after cache refresh"
        )
        detail_after = client.get(f"/rides/{ride_id}")
    assert detail_after.status_code == 200
    assert detail_after.json()["route_geometry"] == fresh_geometry
