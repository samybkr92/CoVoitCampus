import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPinOff } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export function RouteMap({
  departureLat,
  departureLon,
  departureLabel,
  destinationLat,
  destinationLon,
  destinationLabel,
  geometryGeojson = null,
  heightClass = "h-64 sm:h-72",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const { isDark } = useTheme();

  const hasCoords =
    typeof departureLat === "number" &&
    typeof departureLon === "number" &&
    typeof destinationLat === "number" &&
    typeof destinationLon === "number";

  useEffect(() => {
    if (!hasCoords || !containerRef.current) return undefined;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
      attributionControl: true,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const strokePrimary = isDark ? "#F8C2D6" : "#C24E7C";
    const strokeSecondary = isDark ? "#F5B6CE" : "#9E3B63";

    const depMarker = L.circleMarker([departureLat, departureLon], {
      radius: 8,
      color: strokePrimary,
      weight: 3,
      fillColor: "#F59E0B",
      fillOpacity: 1,
    })
      .bindPopup(`<strong>Departure</strong><br/>${departureLabel || "Origin"}`)
      .addTo(map);

    const dstMarker = L.circleMarker([destinationLat, destinationLon], {
      radius: 8,
      color: strokePrimary,
      weight: 3,
      fillColor: strokeSecondary,
      fillOpacity: 1,
    })
      .bindPopup(`<strong>Campus</strong><br/>${destinationLabel || "Destination"}`)
      .addTo(map);

    const bounds = L.latLngBounds([
      [departureLat, departureLon],
      [destinationLat, destinationLon],
    ]);

    if (geometryGeojson && geometryGeojson.type === "LineString") {
      const routeLayer = L.geoJSON(geometryGeojson, {
        style: {
          color: strokePrimary,
          weight: 4,
          opacity: 0.92,
        },
      }).addTo(map);
      bounds.extend(routeLayer.getBounds());
    } else {
      L.polyline(
        [
          [departureLat, departureLon],
          [destinationLat, destinationLon],
        ],
        {
          color: strokeSecondary,
          weight: 3,
          dashArray: "6, 8",
          opacity: 0.85,
        }
      ).addTo(map);
    }

    map.fitBounds(bounds, { padding: [32, 32] });

    depMarker.bringToFront();
    dstMarker.bringToFront();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [
    hasCoords,
    departureLat,
    departureLon,
    departureLabel,
    destinationLat,
    destinationLon,
    destinationLabel,
    geometryGeojson,
    isDark,
  ]);

  if (!hasCoords) {
    return (
      <div className="flex items-start gap-3 rounded-panel border border-border bg-elevated/60 px-4 py-4 text-sm text-muted">
        <MapPinOff className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        <div>
          <p className="font-medium text-charcoal">Route map unavailable for this listing</p>
          <p className="mt-0.5">
            Coordinates were not supplied for one or both locations, so CoVoitCampus omits the map
            instead of displaying an empty frame.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-panel border border-border bg-surface">
      <div
        ref={containerRef}
        className={`w-full max-w-full ${heightClass}`}
        aria-label={`Route map from ${departureLabel} to ${destinationLabel}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-elevated/70 px-3 py-2 text-xs text-muted">
        <span>
          {geometryGeojson
            ? "Road route via OSRM & OpenStreetMap"
            : "Approximate marker corridor (OSRM polyline unavailable)"}
        </span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border border-forest bg-amberbrand" />
            Departure
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border border-forest bg-campus" />
            Campus
          </span>
        </span>
      </div>
    </div>
  );
}
