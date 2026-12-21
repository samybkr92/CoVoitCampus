import math
from unittest.mock import MagicMock, patch

import httpx
import pytest

from app.services.routing_service import load_preset_locations, search_locations


def _mock_httpx_client(*, json_payload=None, raise_for_status_exc=None, get_exc=None):
    mock_response = MagicMock()
    if raise_for_status_exc is not None:
        mock_response.raise_for_status.side_effect = raise_for_status_exc
    else:
        mock_response.raise_for_status.return_value = None

    if isinstance(json_payload, Exception):
        mock_response.json.side_effect = json_payload
    else:
        mock_response.json.return_value = json_payload

    mock_http_client = MagicMock()
    if get_exc is not None:
        mock_http_client.get.side_effect = get_exc
    else:
        mock_http_client.get.return_value = mock_response

    mock_client_cls = MagicMock()
    mock_client_cls.return_value.__enter__.return_value = mock_http_client
    return mock_client_cls, mock_http_client


def test_local_algerian_presets_return_without_calling_nominatim():
    with patch("app.services.routing_service.httpx.Client") as mock_client_cls:
        empty_results = search_locations("", include_remote=True)
        short_results = search_locations("ab", include_remote=True)
        many_local_results = search_locations("Alger", include_remote=True)
        rouiba_results = search_locations("rouiba", include_remote=False)

    mock_client_cls.assert_not_called()
    assert len(empty_results) == 12
    assert all(r.source in {"preset_campus", "preset_municipality"} for r in empty_results)
    assert isinstance(short_results, list)
    assert len(many_local_results) >= 3
    assert any(r.name == "Rouiba" and r.source == "preset_municipality" for r in rouiba_results)


def test_preset_locations_have_valid_coordinates():
    locations = load_preset_locations()
    all_entries = locations.get("campuses", []) + locations.get("municipalities", [])
    assert all_entries

    for entry in all_entries:
        lat = float(entry["lat"])
        lon = float(entry["lon"])
        assert math.isfinite(lat) and math.isfinite(lon)
        assert -90.0 <= lat <= 90.0
        assert -180.0 <= lon <= 180.0
        # Preset catalog represents Algerian campuses and municipalities
        assert 18.0 <= lat <= 38.0
        assert -9.0 <= lon <= 12.0


def test_nominatim_success_merges_results_and_respects_request_contract():
    payload = [
        {
            "name": "Bab El Oued",
            "display_name": "Bab El Oued, Alger, Algérie",
            "lat": "36.7911",
            "lon": "3.0497",
        },
        {
            "name": "",
            "display_name": "El Harrach, Alger, Algérie",
            "lat": "36.7213",
            "lon": "3.1376",
        },
    ]
    mock_client_cls, mock_http_client = _mock_httpx_client(json_payload=payload)

    with patch("app.services.routing_service.httpx.Client", mock_client_cls):
        results = search_locations("Bab El Oued", include_remote=True)

    assert len(results) == 2
    assert results[0].name == "Bab El Oued"
    assert results[0].display_name == "Bab El Oued, Alger, Algérie"
    assert results[0].lat == pytest.approx(36.7911)
    assert results[0].lon == pytest.approx(3.0497)
    assert results[0].source == "nominatim"
    # When name is empty, falls back to the first segment of display_name
    assert results[1].name == "El Harrach"
    assert results[1].source == "nominatim"

    mock_client_cls.assert_called_once()
    assert mock_client_cls.call_args.kwargs["timeout"] <= 3.0
    call_kwargs = mock_http_client.get.call_args.kwargs
    assert call_kwargs["params"] == {
        "q": "Bab El Oued",
        "countrycodes": "dz",
        "format": "json",
        "limit": 4,
    }
    assert call_kwargs["headers"]["User-Agent"] == "CoVoitCampus-UniversityProject/1.0"


@pytest.mark.parametrize("status_code", [429, 500, 503])
def test_nominatim_http_errors_fall_back_to_local_presets(status_code):
    request = httpx.Request("GET", "https://nominatim.openstreetmap.org/search")
    response = httpx.Response(status_code, request=request)
    http_error = httpx.HTTPStatusError("Upstream error", request=request, response=response)
    mock_client_cls, _ = _mock_httpx_client(raise_for_status_exc=http_error)

    with patch("app.services.routing_service.httpx.Client", mock_client_cls):
        results = search_locations("Rouiba", include_remote=True)

    assert results
    assert all(r.source != "nominatim" for r in results)
    assert any(r.name == "Rouiba" for r in results)


def test_nominatim_timeout_and_connection_error_fall_back_to_local_presets():
    for exc in (httpx.TimeoutException("Timed out"), httpx.ConnectError("Connection refused")):
        mock_client_cls, _ = _mock_httpx_client(get_exc=exc)
        with patch("app.services.routing_service.httpx.Client", mock_client_cls):
            results = search_locations("Rouiba", include_remote=True)

        assert results
        assert all(r.source != "nominatim" for r in results)
        assert any(r.name == "Rouiba" for r in results)


@pytest.mark.parametrize(
    "bad_payload",
    [
        ValueError("Invalid JSON"),
        {"error": "rate_limited"},
        [{"name": "Missing Display", "lat": "36.75", "lon": "3.05"}],
        [{"name": "Empty Display", "display_name": "   ", "lat": "36.75", "lon": "3.05"}],
        [{"name": "Missing Coords", "display_name": "Nowhere, DZ"}],
        [{"name": "Non-Numeric Lat", "display_name": "Bad, DZ", "lat": "abc", "lon": "3.05"}],
        [{"name": "Non-Numeric Lon", "display_name": "Bad, DZ", "lat": "36.75", "lon": "xyz"}],
        [{"name": "Bool Lat", "display_name": "Bad, DZ", "lat": True, "lon": "3.05"}],
        [{"name": "NaN Lat", "display_name": "Bad, DZ", "lat": "nan", "lon": "3.05"}],
        [{"name": "Inf Lon", "display_name": "Bad, DZ", "lat": "36.75", "lon": "inf"}],
        [{"name": "Neg Inf Lat", "display_name": "Bad, DZ", "lat": "-inf", "lon": "3.05"}],
        [{"name": "Lat Too High", "display_name": "Bad, DZ", "lat": "90.1", "lon": "3.05"}],
        [{"name": "Lat Too Low", "display_name": "Bad, DZ", "lat": "-90.1", "lon": "3.05"}],
        [{"name": "Lon Too High", "display_name": "Bad, DZ", "lat": "36.75", "lon": "180.1"}],
        [{"name": "Lon Too Low", "display_name": "Bad, DZ", "lat": "36.75", "lon": "-180.1"}],
        [None],
    ],
)
def test_nominatim_malformed_or_incomplete_responses_fall_back_to_presets(bad_payload):
    mock_client_cls, _ = _mock_httpx_client(json_payload=bad_payload)

    with patch("app.services.routing_service.httpx.Client", mock_client_cls):
        results = search_locations("Rouiba", include_remote=True)

    assert results
    assert all(r.source != "nominatim" for r in results)
    assert any(r.name == "Rouiba" for r in results)


def test_nominatim_partial_malformed_response_does_not_leak_partial_results():
    payload = [
        {
            "name": "Bab El Oued",
            "display_name": "Bab El Oued, Alger, Algérie",
            "lat": "36.7911",
            "lon": "3.0497",
        },
        {
            "name": "Broken Entry",
            "display_name": "Broken, Alger, Algérie",
            "lat": "999.0",
            "lon": "3.0497",
        },
    ]
    mock_client_cls, _ = _mock_httpx_client(json_payload=payload)

    with patch("app.services.routing_service.httpx.Client", mock_client_cls):
        results = search_locations("Rouiba", include_remote=True)

    assert results
    assert all(r.source != "nominatim" for r in results)
    assert all(r.name != "Bab El Oued" for r in results)
    assert any(r.name == "Rouiba" for r in results)


def test_geocode_result_schema_rejects_invalid_coordinates():
    from pydantic import ValidationError

    from app.schemas.routing import GeocodeResult

    for lat, lon in [(float("nan"), 3.0), (float("inf"), 3.0), (91.0, 3.0), (36.0, -181.0)]:
        with pytest.raises(ValidationError):
            GeocodeResult(
                name="Bad",
                display_name="Bad, DZ",
                lat=lat,
                lon=lon,
                source="nominatim",
            )
