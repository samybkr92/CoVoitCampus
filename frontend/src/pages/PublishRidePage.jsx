import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, Calculator, Fuel, Info, MapPin } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { combineAlgiersDateTimeToIso, formatDzd, toLocalDateTimeInputs } from "../lib/format";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RouteMap } from "../components/RouteMap";
import WindowFrame from "../components/WindowFrame";
import { useI18n } from "../i18n/I18nContext";

export function PublishRidePage() {
  const { t } = useI18n();
  const { rideId } = useParams();
  const isEditMode = Boolean(rideId);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [departureLocation, setDepartureLocation] = useState(
    user?.usual_departure_municipality || ""
  );
  const [departureLat, setDepartureLat] = useState(null);
  const [departureLon, setDepartureLon] = useState(null);

  const [destinationCampus, setDestinationCampus] = useState(user?.university || "");
  const [destinationLat, setDestinationLat] = useState(null);
  const [destinationLon, setDestinationLon] = useState(null);

  const [travelDate, setTravelDate] = useState("");
  const [travelTime, setTravelTime] = useState("08:00");
  const [capacity, setCapacity] = useState("3");
  const [baseFare, setBaseFare] = useState("");
  const [comfortAvailable, setComfortAvailable] = useState(true);
  const [waypointsText, setWaypointsText] = useState("");
  const [notes, setNotes] = useState("");

  const [fuelType, setFuelType] = useState("essence_sans_plomb");
  const [fuelConfig, setFuelConfig] = useState(null);
  const [routeEstimate, setRouteEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [existingLocks, setExistingLocks] = useState({
    hasActiveBookings: false,
    hasAcceptedBookings: false,
    acceptedSeats: 0,
  });

  useEffect(() => {
    api
      .getFuelConfig()
      .then((cfg) => {
        setFuelConfig(cfg);
        if (cfg.default_fuel_type) setFuelType(cfg.default_fuel_type);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditMode) return;
    let active = true;
    setLoadingExisting(true);
    api
      .getRide(rideId)
      .then((ride) => {
        if (!active) return;
        setDepartureLocation(ride.departure_location);
        setDepartureLat(ride.departure_lat);
        setDepartureLon(ride.departure_lon);
        setDestinationCampus(ride.destination_campus);
        setDestinationLat(ride.destination_lat);
        setDestinationLon(ride.destination_lon);
        const dtInputs = toLocalDateTimeInputs(ride.departure_at);
        setTravelDate(dtInputs.date);
        setTravelTime(dtInputs.time);
        setCapacity(String(ride.initial_capacity));
        setBaseFare(String(Math.round(Number(ride.base_fare_dzd))));
        setComfortAvailable(Boolean(ride.comfort_available));
        setWaypointsText((ride.waypoints || []).join(", "));
        setNotes(ride.notes || "");
        setExistingLocks({
          hasActiveBookings:
            (ride.pending_requests_count || 0) > 0 || (ride.accepted_seats_count || 0) > 0,
          hasAcceptedBookings: (ride.accepted_seats_count || 0) > 0,
          acceptedSeats: ride.accepted_seats_count || 0,
        });
      })
      .catch((err) => {
        if (active) setError(err.message || t("Could not load ride for editing."));
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });
    return () => {
      active = false;
    };
  }, [isEditMode, rideId, t]);

  useEffect(() => {
    if (
      departureLat === null ||
      departureLon === null ||
      destinationLat === null ||
      destinationLon === null
    ) {
      setRouteEstimate(null);
      setEstimating(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setEstimating(true);

    api
      .estimateRoute(
        {
          departure_lat: departureLat,
          departure_lon: departureLon,
          destination_lat: destinationLat,
          destination_lon: destinationLon,
          fuel_type: fuelType,
        },
        { signal: controller.signal }
      )
      .then((est) => {
        if (active && !controller.signal.aborted) {
          setRouteEstimate(est);
        }
      })
      .catch((err) => {
        if (err?.name === "AbortError" || !active || controller.signal.aborted) {
          return;
        }
        // Non-blocking
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setEstimating(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [departureLat, departureLon, destinationLat, destinationLon, fuelType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!travelDate || !travelTime) {
      setError("Please select both departure date and time.");
      return;
    }
    if (!baseFare || Number(baseFare) <= 0) {
      setError("Base fare must be greater than 0 DZD.");
      return;
    }

    const waypoints = waypointsText
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const departureIso = combineAlgiersDateTimeToIso(travelDate, travelTime);
      if (isEditMode) {
        await api.updateRide(rideId, {
          departure_at: departureIso,
          initial_capacity: Number(capacity),
          base_fare_dzd: Number(baseFare),
          comfort_available: comfortAvailable,
          waypoints,
          notes: notes.trim() || null,
        });
        showToast(t("Ride updated successfully."));
        navigate("/my-rides");
      } else {
        const created = await api.createRide({
          departure_location: departureLocation.trim(),
          departure_lat: departureLat,
          departure_lon: departureLon,
          destination_campus: destinationCampus.trim(),
          destination_lat: destinationLat,
          destination_lon: destinationLon,
          departure_at: departureIso,
          initial_capacity: Number(capacity),
          base_fare_dzd: Number(baseFare),
          comfort_available: comfortAvailable,
          waypoints,
          notes: notes.trim() || null,
        });
        showToast(t("Ride published! Passengers can now find and request seats."));
        navigate(`/rides/${created.id}`);
      }
    } catch (err) {
      setError(err.message || t("Could not save ride."));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6" aria-busy="true">
        <div className="h-72 animate-pulse rounded-3xl bg-[#0E0E0E] ring-1 ring-white/[0.06]" />
      </div>
    );
  }

  if (user && !user.can_drive) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <WindowFrame title={t("Driver role required")}>
          <h1 className="font-wide text-2xl font-semibold text-white">
            {t("Your account is registered as a Passenger")}
          </h1>
          <p className="mt-2 text-sm text-white/45">
            {t(
              "Users cannot act as both Driver and Passenger at the same time. Switch your active role to Driver inside your profile to publish trips."
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/profile"
              className="btn-press inline-flex min-h-[42px] items-center rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB]"
            >
              {t("Switch role in Profile")}
            </Link>
            <Link
              to="/explore"
              className="btn-press inline-flex min-h-[42px] items-center rounded-full bg-white/[0.06] px-5 text-sm font-medium text-white ring-1 ring-white/15 hover:bg-white/[0.1]"
            >
              {t("Browse rides")}
            </Link>
          </div>
        </WindowFrame>
      </div>
    );
  }

  const parsedFare = Number(baseFare || 0);
  const comfortPreview = parsedFare > 0 && comfortAvailable ? Math.round(parsedFare * 0.25) : 0;
  const inputCls =
    "mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F8C2D6]/60 [color-scheme:dark] disabled:cursor-not-allowed disabled:bg-white/[0.03] disabled:text-white/40";

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 lg:px-8">
      <div>
        <h1 className="font-wide text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
          {isEditMode ? t("Edit upcoming ride") : t("Publish a campus ride")}
        </h1>
        <p className="mt-1.5 text-sm text-white/45">
          {t(
            "Set your town-to-campus itinerary. Active driver rides must be scheduled at least 2 hours apart and cannot overlap."
          )}
        </p>
      </div>

      {isEditMode && existingLocks.hasActiveBookings && (
        <div className="mt-5 flex items-start gap-3 rounded-panel border border-amberbrand/35 bg-amberbrand-soft p-4 text-sm text-charcoal">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amberbrand" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {t("Some ride fields are locked due to existing bookings")}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {t(
                "Base fare and Front Seat Comfort cannot be changed while pending or accepted requests exist."
              )}
              {existingLocks.hasAcceptedBookings
                ? ` ${t("Departure time is also locked and capacity cannot drop below {seats} accepted seat(s).", { seats: existingLocks.acceptedSeats })}`
                : ""}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-panel border border-danger/35 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="text-charcoal">
            <p className="font-semibold">{t("Could not publish ride")}</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <WindowFrame title={t("01 · Corridor")} subtitle={t("Departure & destination")}>
          <h2 className="font-heading text-lg font-bold text-charcoal">
            {t("1. Departure & destination")}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {t(
              "Choose a preset town/campus or click “Find coords” to enable road distance estimation and map preview."
            )}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <LocationAutocomplete
              label={t("Departure municipality")}
              required
              value={departureLocation}
              onChange={(val) => {
                if (!isEditMode) {
                  setDepartureLocation(val);
                  setDepartureLat(null);
                  setDepartureLon(null);
                }
              }}
              onSelectLocation={
                isEditMode
                  ? null
                  : (loc) => {
                      setDepartureLocation(loc.name);
                      setDepartureLat(loc.lat);
                      setDepartureLon(loc.lon);
                    }
              }
              selectedCoords={departureLat !== null}
              placeholder={t("e.g. Rouiba")}
              helpText={
                isEditMode
                  ? t(
                      "Origin cannot be changed when editing; cancel and republish to change route."
                    )
                  : t("Town or neighborhood pickup point.")
              }
            />

            <LocationAutocomplete
              label={t("Destination campus")}
              required
              value={destinationCampus}
              onChange={(val) => {
                if (!isEditMode) {
                  setDestinationCampus(val);
                  setDestinationLat(null);
                  setDestinationLon(null);
                }
              }}
              onSelectLocation={
                isEditMode
                  ? null
                  : (loc) => {
                      setDestinationCampus(loc.name);
                      setDestinationLat(loc.lat);
                      setDestinationLon(loc.lon);
                    }
              }
              selectedCoords={destinationLat !== null}
              placeholder={t("e.g. USTHB — Bab Ezzouar")}
              helpText={t("University hub or faculty campus.")}
            />
          </div>

          {!isEditMode && departureLat !== null && destinationLat !== null && (
            <div className="mt-5 space-y-3">
              <RouteMap
                departureLat={departureLat}
                departureLon={departureLon}
                departureLabel={departureLocation}
                destinationLat={destinationLat}
                destinationLon={destinationLon}
                destinationLabel={destinationCampus}
                geometryGeojson={routeEstimate?.geometry_geojson}
                heightClass="h-56"
              />

              {estimating && (
                <p className="font-mono text-xs text-muted">
                  {t("Calculating OSRM road distance and suggested fare…")}
                </p>
              )}

              {routeEstimate?.warning && (
                <div className="flex items-start gap-2.5 rounded-panel border border-amberbrand/35 bg-amberbrand-soft p-3 text-xs text-charcoal">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amberbrand" aria-hidden="true" />
                  <span>{routeEstimate.warning}</span>
                </div>
              )}
            </div>
          )}
        </WindowFrame>

        <WindowFrame title={t("02 · Schedule")} subtitle={t("Local Algiers time")}>
          <h2 className="font-heading text-lg font-bold text-charcoal">{t("2. Date & time")}</h2>
          <p className="mt-1 text-xs text-muted">
            {t("Times are in local campus time (Africa/Algiers, UTC+1) and stored in UTC.")}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pub-date" className="block text-sm font-medium text-charcoal">
                {t("Departure date")} <span className="text-danger">*</span>
              </label>
              <input
                id="pub-date"
                type="date"
                required
                disabled={isEditMode && existingLocks.hasAcceptedBookings}
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="pub-time" className="block text-sm font-medium text-charcoal">
                {t("Departure time")} <span className="text-danger">*</span>
              </label>
              <input
                id="pub-time"
                type="time"
                required
                disabled={isEditMode && existingLocks.hasAcceptedBookings}
                value={travelTime}
                onChange={(e) => setTravelTime(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        </WindowFrame>

        <WindowFrame title={t("03 · Capacity & Pricing")} subtitle={t("DZD per seat")}>
          <h2 className="font-heading text-lg font-bold text-charcoal">{t("3. Seats & fare")}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pub-seats" className="block text-sm font-medium text-charcoal">
                {t("Passenger seats offered")} <span className="text-danger">*</span>
              </label>
              <select
                id="pub-seats"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className={inputCls}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {t("seat")}
                    {n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted">
                {t("Available seats for passengers (1–6 seats).")}
              </p>
            </div>

            <div>
              <label htmlFor="pub-fare" className="block text-sm font-medium text-charcoal">
                {t("Base fare per seat (DZD)")} <span className="text-danger">*</span>
              </label>
              <input
                id="pub-fare"
                type="number"
                required
                min="1"
                max="50000"
                step="1"
                disabled={isEditMode && existingLocks.hasActiveBookings}
                value={baseFare}
                onChange={(e) => setBaseFare(e.target.value)}
                placeholder={t("e.g. 150")}
                className={inputCls}
              />
              <p className="mt-1 text-xs text-muted">
                {isEditMode && existingLocks.hasActiveBookings
                  ? t("Locked while pending or accepted bookings exist.")
                  : t("You set the final base fare in Algerian Dinars (DZD).")}
              </p>
            </div>
          </div>

          {routeEstimate && routeEstimate.distance_km !== null && (
            <div className="window-row mt-5 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-white">
                    <Calculator className="h-4 w-4 text-[#F8C2D6]" aria-hidden="true" />
                    {t("OSRM route:")} {Number(routeEstimate.distance_km).toFixed(1)} {t("km · ~")}
                    {routeEstimate.duration_min} {t("min")}
                  </p>
                  <p className="text-xs text-white/45">
                    {t("Suggested fare (illustrative estimate, does not lock your price):")}{" "}
                    <strong className="font-mono text-[#F8C2D6]">
                      {formatDzd(routeEstimate.suggested_fare_dzd)}
                    </strong>{" "}
                    {t("per seat")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {fuelConfig?.fuels && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-white/45">
                      <Fuel className="h-3.5 w-3.5" aria-hidden="true" />
                      <select
                        aria-label={t("Fuel type for fare suggestion")}
                        value={fuelType}
                        onChange={(e) => setFuelType(e.target.value)}
                        className="min-h-[36px] rounded-full bg-[#090909] px-3 text-xs text-white ring-1 ring-white/10"
                      >
                        {Object.entries(fuelConfig.fuels).map(([key, item]) => (
                          <option key={key} value={key}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setBaseFare(String(Math.round(Number(routeEstimate.suggested_fare_dzd))))
                    }
                    className="btn-press min-h-[36px] rounded-full bg-[#F8C2D6]/15 px-3.5 text-xs font-semibold text-[#F8C2D6] ring-1 ring-[#F8C2D6]/30 hover:bg-[#F8C2D6]/25"
                  >
                    {t("Use suggestion")}
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-white/40">{routeEstimate.disclaimer}</p>
            </div>
          )}
        </WindowFrame>

        <WindowFrame title={t("04 · Comfort & Notes")} subtitle={t("Optional tier")}>
          <h2 className="font-sans text-lg font-semibold text-white">
            {t("4. Comfort option & notes")}
          </h2>
          <div className="mt-4 space-y-4">
            <label
              className={`window-row flex items-start gap-3 p-4 ${
                isEditMode && existingLocks.hasActiveBookings
                  ? "cursor-not-allowed opacity-70"
                  : "cursor-pointer"
              }`}
            >
              <input
                type="checkbox"
                disabled={isEditMode && existingLocks.hasActiveBookings}
                checked={comfortAvailable}
                onChange={(e) => setComfortAvailable(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 accent-[#F8C2D6]"
              />
              <div className="text-sm">
                <span className="font-semibold text-white">
                  {t("Offer Front Seat Comfort upgrade (+25% surcharge)")}
                </span>
                <p className="mt-0.5 text-xs text-white/45">
                  {t(
                    "Passengers may optionally pay +25% on one base seat fare to reserve the front seat."
                  )}
                  {parsedFare > 0 && comfortAvailable
                    ? ` ${t("On {fare}, the surcharge is +{extra} ({total} total).", { fare: formatDzd(parsedFare), extra: formatDzd(comfortPreview), total: formatDzd(parsedFare + comfortPreview) })}`
                    : ""}
                </p>
              </div>
            </label>

            <div>
              <label htmlFor="pub-waypoints" className="block text-sm font-medium text-white/80">
                {t("Optional stops along the way")}
              </label>
              <input
                id="pub-waypoints"
                type="text"
                value={waypointsText}
                onChange={(e) => setWaypointsText(e.target.value)}
                placeholder={t("Comma-separated stops, e.g. Dar El Beida, Bab Ezzouar Station")}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pub-notes" className="block text-sm font-medium text-white/80">
                {t("Pickup notes for passengers (optional)")}
              </label>
              <textarea
                id="pub-notes"
                rows={3}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("Meeting point, luggage space, or punctuality guidelines")}
                className="mt-1.5 w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
              />
            </div>
          </div>
        </WindowFrame>

        <WindowFrame title={t("05 · Final Review")} subtitle={t("Publish trip")}>
          <h2 className="font-sans text-lg font-semibold text-white">
            {t("5. Review &")} {isEditMode ? t("save changes") : "publish"}
          </h2>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-sm text-white/50">
            <div className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#F8C2D6]" aria-hidden="true" />
              <span>
                {departureLocation || t("Departure")} → {destinationCampus || t("Campus")} &middot;{" "}
                <span className="font-mono">
                  {capacity} {t("seat")}
                  {Number(capacity) > 1 ? "s" : ""} &middot;{" "}
                  {parsedFare > 0 ? formatDzd(parsedFare) : t("Set base fare")}
                </span>
              </span>
            </div>
            <div className="flex w-full gap-3 sm:w-auto">
              <Link
                to={isEditMode ? "/my-rides" : "/explore"}
                className="btn-press inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-white/[0.05] px-4 text-sm font-medium text-white ring-1 ring-white/15 hover:bg-white/[0.09] sm:flex-initial"
              >
                {t("Cancel")}
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="btn-press inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-[#F8C2D6] px-6 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB] disabled:opacity-60 sm:flex-initial"
              >
                {submitting
                  ? isEditMode
                    ? "Saving…"
                    : "Publishing…"
                  : isEditMode
                    ? t("Save ride changes")
                    : t("Publish ride")}
              </button>
            </div>
          </div>
        </WindowFrame>
      </form>
    </div>
  );
}
