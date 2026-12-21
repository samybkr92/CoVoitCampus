import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Info,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDzd, formatRideDateTime, getInitials } from "../lib/format";
import { ModalDialog } from "../components/ModalDialog";
import { RouteMap } from "../components/RouteMap";
import { RideStatusBadge } from "../components/StatusBadge";
import WindowFrame from "../components/WindowFrame";
import { useI18n } from "../i18n/I18nContext";

export function RideDetailPage() {
  const { t } = useI18n();
  const { rideId } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [seatCount, setSeatCount] = useState(1);
  const [frontSeatComfort, setFrontSeatComfort] = useState(false);
  const [passengerNote, setPassengerNote] = useState("");
  const [farePreview, setFarePreview] = useState(null);
  const [fareLoading, setFareLoading] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");

  const loadRide = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getRide(rideId);
      setRide(data);
      if (!data.comfort_available) {
        setFrontSeatComfort(false);
      }
      if (data.available_seats > 0) {
        setSeatCount((prev) => Math.min(prev, data.available_seats));
      }
    } catch (err) {
      setError(err.message || t("Could not load ride details."));
    } finally {
      setLoading(false);
    }
  }, [rideId, t]);

  useEffect(() => {
    loadRide();
  }, [loadRide]);

  useEffect(() => {
    if (!ride) return undefined;
    let active = true;
    setFareLoading(true);
    api
      .previewFare(ride.id, seatCount, frontSeatComfort && ride.comfort_available)
      .then((res) => {
        if (active) setFarePreview(res);
      })
      .catch(() => {
        if (active) setFarePreview(null);
      })
      .finally(() => {
        if (active) setFareLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ride, seatCount, frontSeatComfort]);

  const handleOpenConfirm = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/rides/${rideId}` } });
      return;
    }
    setBookingError("");
    setConfirmOpen(true);
  };

  const handleConfirmBooking = async () => {
    setBookingError("");
    setBookingSubmitting(true);
    try {
      await api.requestBooking(ride.id, {
        seat_count: seatCount,
        front_seat_comfort: Boolean(frontSeatComfort && ride.comfort_available),
        passenger_note: passengerNote.trim() || null,
      });
      setConfirmOpen(false);
      showToast(t("Booking request sent to the driver."));
      navigate("/my-bookings");
    } catch (err) {
      setBookingError(err.message || t("Could not submit booking request."));
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-busy="true">
        <div className="h-64 animate-pulse rounded-window border border-border bg-surface" />
      </div>
    );
  }

  if (error || !ride) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-panel border border-danger/35 bg-danger-soft p-6">
          <h1 className="font-heading text-xl font-bold text-charcoal">{t("Ride unavailable")}</h1>
          <p className="mt-1 text-sm text-muted">{error || t("This ride could not be found.")}</p>
          <Link
            to="/explore"
            className="btn-press mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-control bg-forest px-4 text-sm font-semibold text-onforest"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("Back to ride search")}
          </Link>
        </div>
      </div>
    );
  }

  const dt = formatRideDateTime(ride.departure_at);
  const isDriver = user && user.id === ride.driver_id;
  const isDeparted = new Date(ride.departure_at) <= new Date();
  const canRequestBooking =
    !isDriver &&
    ride.status === "PUBLISHED" &&
    ride.available_seats > 0 &&
    !isDeparted &&
    (!user || user.can_ride);

  let unavailableReason = "";
  if (isDriver) {
    unavailableReason = t("This is your own published ride. Manage requests from My rides.");
  } else if (ride.status === "CANCELLED") {
    unavailableReason = t("This ride was cancelled by the driver.");
  } else if (ride.status === "FULL" || ride.available_seats === 0) {
    unavailableReason = t("All seats on this ride have already been confirmed.");
  } else if (ride.status === "COMPLETED" || isDeparted) {
    unavailableReason = t("This ride has already departed.");
  } else if (user && !user.can_ride) {
    unavailableReason = t(
      "Driver accounts cannot reserve seats as passengers at the same time. Switch to Passenger in Profile if needed."
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-campus hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("Back to search results")}
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <WindowFrame
            title={t("Route Itinerary")}
            subtitle={t("Trip {id}", { id: ride.id.slice(0, 6) })}
            badge={<RideStatusBadge status={ride.status} />}
          >
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
                <Calendar className="h-4 w-4 text-campus" aria-hidden="true" />
                {dt.date}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
                <Clock className="h-4 w-4 text-campus" aria-hidden="true" />
                {dt.time} {t("(Africa/Algiers)")}
              </span>
            </div>

            <h1 className="font-wide mt-4 flex flex-wrap items-center gap-2.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              <span>{ride.departure_location}</span>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#F8C2D6]" aria-hidden="true" />
              <span>{ride.destination_campus}</span>
            </h1>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted">{t("Seats available")}</p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono font-semibold text-charcoal">
                  <Users className="h-4 w-4 text-campus" aria-hidden="true" />
                  {ride.available_seats} / {ride.initial_capacity}
                </p>
              </div>
              {ride.distance_km !== null && ride.distance_km !== undefined && (
                <div>
                  <p className="text-xs text-muted">{t("Road distance (OSRM)")}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono font-semibold text-charcoal">
                    <MapPin className="h-4 w-4 text-campus" aria-hidden="true" />
                    {Number(ride.distance_km).toFixed(1)} {t("km")}
                    {ride.estimated_duration_min ? ` (~${ride.estimated_duration_min}m)` : ""}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted">{t("Base fare per seat")}</p>
                <p className="mt-0.5 font-mono font-bold text-campus">
                  {formatDzd(ride.base_fare_dzd)}
                </p>
              </div>
            </div>

            {ride.waypoints && ride.waypoints.length > 0 && (
              <div className="mt-4 rounded-panel border border-border bg-elevated/60 px-4 py-3 text-sm">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {t("Intermediate stops")}
                </p>
                <p className="mt-1 text-charcoal">{ride.waypoints.join(" → ")}</p>
              </div>
            )}

            {ride.notes && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {t("Driver note")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-charcoal">{ride.notes}</p>
              </div>
            )}
          </WindowFrame>

          <RouteMap
            departureLat={ride.departure_lat}
            departureLon={ride.departure_lon}
            departureLabel={ride.departure_location}
            destinationLat={ride.destination_lat}
            destinationLon={ride.destination_lon}
            destinationLabel={ride.destination_campus}
            geometryGeojson={ride.route_geometry}
          />

          <WindowFrame title={t("Student Driver")}>
            <div className="flex items-start gap-3.5">
              {ride.driver?.avatar_url ? (
                <img
                  src={ride.driver.avatar_url}
                  alt={ride.driver.display_name}
                  className="h-12 w-12 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sage font-heading text-sm font-bold text-campus">
                  {getInitials(ride.driver?.display_name)}
                </span>
              )}
              <div className="space-y-1">
                <p className="font-heading text-base font-bold text-charcoal">
                  {ride.driver?.display_name}
                </p>
                {ride.driver?.university && (
                  <p className="text-sm text-muted">{ride.driver.university}</p>
                )}
                {ride.driver?.usual_departure_municipality && (
                  <p className="text-xs text-muted">
                    {t("Usually departs from")} {ride.driver.usual_departure_municipality}
                  </p>
                )}
                {ride.driver?.bio && (
                  <p className="pt-1 text-sm leading-relaxed text-charcoal">{ride.driver.bio}</p>
                )}
              </div>
            </div>
          </WindowFrame>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
          <WindowFrame title={t("Seat Reservation")} subtitle={t("Atomic confirmation")}>
            <h2 className="font-heading text-xl font-extrabold text-charcoal">
              {t("Request a seat")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {t("Seats are reserved atomically only when the driver accepts your request.")}
            </p>

            {!canRequestBooking ? (
              <div className="mt-4 rounded-panel border border-border bg-elevated/60 p-4 text-sm text-charcoal">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-campus" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{unavailableReason}</p>
                    {isDriver && (
                      <Link
                        to="/my-rides"
                        className="mt-2 inline-block text-xs font-semibold text-campus hover:underline"
                      >
                        {t("Go to My rides →")}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {/* Interactive Car Cabin Seat & Comfort Picker */}
                <div className="window-row p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-white/45">
                      {t("Interactive Cabin Selection")}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#F8C2D6]">
                      {seatCount} {t("seat")}
                      {seatCount > 1 ? "s" : ""} {t("selected")}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="flex min-h-[46px] items-center justify-center rounded-xl bg-black/50 px-3 font-mono text-[11px] text-white/45 ring-1 ring-white/[0.06]">
                      {t("Driver Seat")}
                    </div>
                    <button
                      type="button"
                      disabled={!ride.comfort_available}
                      onClick={() => setFrontSeatComfort((v) => !v)}
                      className={`btn-press flex min-h-[46px] flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-all ${
                        !ride.comfort_available
                          ? "cursor-not-allowed bg-black/30 text-white/30 ring-1 ring-white/[0.05]"
                          : frontSeatComfort
                            ? "bg-[#F8C2D6] text-[#0B0B0B]"
                            : "bg-black/60 text-white ring-1 ring-white/10 hover:ring-[#F8C2D6]/50"
                      }`}
                    >
                      <span className="text-[11px] font-semibold">
                        {ride.comfort_available ? t("Front Seat (+25%)") : t("Front Unavailable")}
                      </span>
                      {ride.comfort_available && (
                        <span
                          className={`font-mono text-[10px] ${frontSeatComfort ? "text-[#0B0B0B]/75" : "text-[#F8C2D6]"}`}
                        >
                          {frontSeatComfort ? t("Selected") : t("Tap to upgrade")}
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {Array.from(
                      { length: Math.min(3, ride.available_seats) },
                      (_, idx) => idx + 1
                    ).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSeatCount(n)}
                        className={`btn-press flex min-h-[44px] flex-col items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                          seatCount === n
                            ? "bg-[#F8C2D6] text-[#0B0B0B]"
                            : seatCount > n
                              ? "bg-[#F8C2D6]/15 text-[#F8C2D6] ring-1 ring-[#F8C2D6]/40"
                              : "bg-black/60 text-white ring-1 ring-white/10 hover:ring-[#F8C2D6]/40"
                        }`}
                      >
                        <span className="font-mono">
                          {n} {t("seat")}
                          {n > 1 ? "s" : ""}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="book-seats" className="block text-sm font-medium text-white/80">
                    {t("Number of seats")}
                  </label>
                  <select
                    id="book-seats"
                    value={seatCount}
                    onChange={(e) => setSeatCount(Number(e.target.value))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F8C2D6]/60"
                  >
                    {Array.from({ length: ride.available_seats }, (_, idx) => idx + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {t("seat")}
                        {n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {ride.comfort_available ? (
                  <label className="window-row flex cursor-pointer items-start gap-3 p-3.5">
                    <input
                      type="checkbox"
                      checked={frontSeatComfort}
                      onChange={(e) => setFrontSeatComfort(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/20 accent-[#F8C2D6]"
                    />
                    <div className="text-sm">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <ShieldCheck className="h-4 w-4 text-[#F8C2D6]" aria-hidden="true" />
                        {t("Front Seat Comfort (+25%)")}
                      </span>
                      <p className="mt-0.5 text-xs text-white/45">
                        {t("Reserve the front passenger seat for +")}
                        {formatDzd(ride.comfort_surcharge_preview_dzd)}{" "}
                        {t("(25% of one base seat fare).")}
                      </p>
                    </div>
                  </label>
                ) : (
                  <p className="window-row px-3.5 py-2.5 text-xs text-white/45">
                    {t("Front Seat Comfort upgrade is not offered on this ride.")}
                  </p>
                )}

                <div>
                  <label htmlFor="book-note" className="block text-sm font-medium text-white/80">
                    {t("Note for the driver (optional)")}
                  </label>
                  <textarea
                    id="book-note"
                    rows={2}
                    maxLength={300}
                    value={passengerNote}
                    onChange={(e) => setPassengerNote(e.target.value)}
                    placeholder={t("Pickup landmark or schedule detail")}
                    className="mt-1.5 w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
                  />
                </div>

                <div className="window-row p-4 text-sm">
                  <p className="font-mono text-[10.5px] font-medium uppercase tracking-wide text-white/45">
                    {t("Price breakdown (calculated by server)")}
                  </p>
                  {fareLoading || !farePreview ? (
                    <p className="mt-2 text-xs text-white/45">{t("Calculating fare…")}</p>
                  ) : (
                    <dl className="mt-2.5 space-y-1.5">
                      <div className="flex justify-between">
                        <dt className="text-white/45">
                          {t("Base fare (")}
                          {farePreview.seat_count} × {formatDzd(farePreview.unit_base_fare_dzd)})
                        </dt>
                        <dd className="font-mono font-medium text-white">
                          {formatDzd(farePreview.base_fare_total_dzd)}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-white/45">{t("Front Seat Comfort (+25%)")}</dt>
                        <dd className="font-mono font-medium text-white">
                          {formatDzd(farePreview.comfort_surcharge_dzd)}
                        </dd>
                      </div>
                      <div className="flex justify-between border-t border-white/[0.06] pt-2 font-mono text-base font-semibold text-[#F8C2D6]">
                        <dt>{t("Total")}</dt>
                        <dd>{formatDzd(farePreview.total_fare_dzd)}</dd>
                      </div>
                    </dl>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleOpenConfirm}
                  className="btn-press inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB]"
                >
                  {isAuthenticated ? t("Review & request booking") : t("Sign in to request seat")}
                </button>
              </div>
            )}

            <div className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted">
              <strong className="text-charcoal">{t("Cancellation policy:")}</strong>{" "}
              {t(
                "Pending requests can be cancelled anytime before departure. Once accepted by the driver, bookings may be cancelled online up to 60 minutes before departure."
              )}
            </div>
          </WindowFrame>
        </aside>
      </div>

      <ModalDialog
        open={confirmOpen}
        onClose={() => !bookingSubmitting && setConfirmOpen(false)}
        title={t("Confirm booking request")}
        description={t(
          "Review your trip and fare snapshot before sending your request to the driver."
        )}
        closeOnBackdrop={!bookingSubmitting}
      >
        <div className="space-y-4 text-sm">
          {bookingError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-panel border border-danger/35 bg-danger-soft p-3 text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-charcoal">{bookingError}</span>
            </div>
          )}

          <div className="space-y-2 rounded-panel border border-border bg-elevated/70 p-4">
            <p className="font-heading font-bold text-charcoal">
              {ride.departure_location} → {ride.destination_campus}
            </p>
            <p className="font-mono text-xs text-muted">{dt.full}</p>
            <div className="space-y-1 border-t border-border pt-2">
              <div className="flex justify-between">
                <span className="text-muted">{t("Seats requested")}</span>
                <span className="font-mono font-medium text-charcoal">{seatCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">{t("Front Seat Comfort")}</span>
                <span className="font-medium text-charcoal">
                  {frontSeatComfort ? t("Selected (+25%)") : t("Not selected")}
                </span>
              </div>
              {farePreview && (
                <div className="flex justify-between pt-1 font-mono text-base font-bold text-campus">
                  <span>{t("Total fare snapshot")}</span>
                  <span>{formatDzd(farePreview.total_fare_dzd)}</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-muted">
            {t("Your seats are confirmed only once")} <strong>{ride.driver?.display_name}</strong>{" "}
            {t("accepts the request.")}
          </p>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={bookingSubmitting}
              onClick={() => setConfirmOpen(false)}
              className="btn-press min-h-[42px] rounded-full bg-white/[0.06] px-5 text-sm font-medium text-white ring-1 ring-white/15 hover:bg-white/[0.1]"
            >
              {t("Back")}
            </button>
            <button
              type="button"
              disabled={bookingSubmitting}
              onClick={handleConfirmBooking}
              className="btn-press min-h-[42px] rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB] disabled:opacity-60"
            >
              {bookingSubmitting ? t("Sending request…") : t("Send booking request")}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
