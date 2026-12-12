import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Car,
  Check,
  Clock,
  Inbox,
  Pencil,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDzd, formatRideDateTime, getInitials } from "../lib/format";
import { ModalDialog } from "../components/ModalDialog";
import { BookingStatusBadge, RideStatusBadge } from "../components/StatusBadge";
import WindowFrame from "../components/WindowFrame";
import { useI18n } from "../i18n/I18nContext";

export function MyRidesPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("upcoming");

  const [bookingsByRide, setBookingsByRide] = useState({});
  const [loadingBookingsRideId, setLoadingBookingsRideId] = useState(null);
  const [expandedRideId, setExpandedRideId] = useState(null);
  const [actionBusyId, setActionBusyId] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingRide, setCancellingRide] = useState(false);

  const loadRides = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.myRides();
      setRides(data || []);
    } catch (err) {
      setError(err.message || t("Could not load your rides."));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (user && !user.can_drive) {
      setLoading(false);
      return;
    }
    loadRides();
  }, [loadRides, user]);

  const loadBookingsForRide = async (rideId) => {
    if (expandedRideId === rideId) {
      setExpandedRideId(null);
      return;
    }
    setExpandedRideId(rideId);
    setLoadingBookingsRideId(rideId);
    try {
      const list = await api.rideBookings(rideId);
      setBookingsByRide((prev) => ({ ...prev, [rideId]: list }));
    } catch (err) {
      showToast(err.message || t("Could not load booking requests."), "error");
    } finally {
      setLoadingBookingsRideId(null);
    }
  };

  const handleDecision = async (bookingId, rideId, decision) => {
    setActionBusyId(bookingId);
    try {
      if (decision === "accept") {
        await api.acceptBooking(bookingId);
        showToast(t("Booking accepted and seats updated."));
      } else {
        await api.rejectBooking(bookingId);
        showToast(t("Booking request declined."), "info");
      }
      const [updatedBookings, updatedRides] = await Promise.all([
        api.rideBookings(rideId),
        api.myRides(),
      ]);
      setBookingsByRide((prev) => ({ ...prev, [rideId]: updatedBookings }));
      setRides(updatedRides);
    } catch (err) {
      showToast(err.message || t("Could not update booking request."), "error");
      loadRides();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelRide = async () => {
    if (!cancelTarget) return;
    setCancellingRide(true);
    try {
      await api.cancelRide(cancelTarget.id);
      showToast(t("Ride cancelled."));
      setCancelTarget(null);
      await loadRides();
    } catch (err) {
      showToast(err.message || t("Could not cancel ride."), "error");
    } finally {
      setCancellingRide(false);
    }
  };

  const now = new Date();
  const upcomingRides = rides.filter(
    (r) => (r.status === "PUBLISHED" || r.status === "FULL") && new Date(r.departure_at) >= now
  );
  const completedRides = rides.filter(
    (r) =>
      r.status === "COMPLETED" ||
      ((r.status === "PUBLISHED" || r.status === "FULL") && new Date(r.departure_at) < now)
  );
  const cancelledRides = rides.filter((r) => r.status === "CANCELLED");

  const historyRides = tab === "cancelled" ? cancelledRides : completedRides;

  const openSeatsTotal = upcomingRides.reduce((acc, r) => acc + Number(r.available_seats || 0), 0);
  const pendingRequestsTotal = upcomingRides.reduce(
    (acc, r) => acc + Number(r.pending_requests_count || 0),
    0
  );
  const acceptedSeatsTotal = upcomingRides.reduce(
    (acc, r) => acc + Number(r.accepted_seats_count || 0),
    0
  );

  if (user && !user.can_drive) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <WindowFrame title={t("Driver role required")}>
          <h1 className="font-wide text-2xl font-semibold text-white">
            {t("Your account is currently registered as a Passenger")}
          </h1>
          <p className="mt-2 text-sm text-white/45">
            {t(
              "Students cannot act as both Driver and Passenger at the same time. Switch your active role to Driver inside your profile to publish and manage trips."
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
              to="/my-bookings"
              className="btn-press inline-flex min-h-[42px] items-center rounded-full bg-white/[0.06] px-5 text-sm font-medium text-white ring-1 ring-white/15 hover:bg-white/[0.1]"
            >
              {t("View my bookings")}
            </Link>
          </div>
        </WindowFrame>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 lg:px-8">
      {/* Header Row — Exact DiarCare Clean Wide Display Title + 1-line Subtitle */}
      <div>
        <h1 className="font-wide text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
          {t("Dashboard")}
        </h1>
        <p className="mt-1 text-sm text-white/45">
          {t("Here is what awaits your corridor departures and incoming seat requests.")}
        </p>
      </div>

      {/* 4 KPI Stat Cards (Exact DiarCare #0E0E0E Rounded-3XL + Borderless Icon Chip + Wide Digit) */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: t("Pending requests"), value: pendingRequestsTotal, Icon: Inbox },
          { label: t("Upcoming trips"), value: upcomingRides.length, Icon: Car },
          { label: t("Open seats"), value: openSeatsTotal, Icon: Users },
          { label: t("Confirmed seats"), value: acceptedSeatsTotal, Icon: Check },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="window-shell p-5">
            <span className="window-icon-badge inline-flex h-9 w-9 items-center justify-center text-white/60">
              <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
            </span>
            <p className="font-wide mt-7 text-[28px] font-semibold leading-none text-white">
              {loading ? "–" : value}
            </p>
            <p className="mt-2 text-xs text-white/45">{label}</p>
          </div>
        ))}
      </div>

      {/* Asymmetric 2-Column Bento Workspace (Exact DiarCare 2 Left Windows + 2 Right Windows) */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.62fr_1fr] lg:items-start">
        <div className="min-w-0 space-y-5">
          {/* Window 1: Upcoming departures (matches Nouvelles demandes) */}
          <div className="window-shell p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-white">{t("Upcoming departures")}</h2>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 text-xs text-white/50 transition-colors hover:text-[#F8C2D6]"
              >
                <span>{t("All corridor trips")}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3" aria-busy="true">
                {[1, 2].map((n) => (
                  <div key={n} className="window-row h-28 animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-danger/35 bg-danger-soft p-5 text-sm"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 text-danger" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-white">{t("Could not load your rides")}</p>
                  <p className="mt-0.5 text-muted">{error}</p>
                </div>
              </div>
            ) : upcomingRides.length === 0 ? (
              <div className="window-dashed flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="window-icon-badge inline-flex h-10 w-10 items-center justify-center text-white/45">
                  <Inbox className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-medium text-white">{t("No upcoming trips")}</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/40">
                  {t(
                    "Publish a commute route from the sidebar when you are ready to accept seats."
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingRides.map((ride) => {
                  const dt = formatRideDateTime(ride.departure_at);
                  const isExpanded = expandedRideId === ride.id;
                  const rideBookings = bookingsByRide[ride.id] || [];
                  const canModify = ride.status === "PUBLISHED" || ride.status === "FULL";

                  return (
                    <WindowFrame
                      key={ride.id}
                      title={t("Trip · {id}", { id: ride.id.slice(0, 6) })}
                      badge={<RideStatusBadge status={ride.status} />}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
                            <span className="inline-flex items-center gap-1.5 text-charcoal">
                              <Calendar className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                              {dt.date}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-charcoal">
                              <Clock className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                              {dt.time}
                            </span>
                          </div>

                          <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-bold text-charcoal">
                            <span>{ride.departure_location}</span>
                            <ArrowRight className="h-4 w-4 text-campus" aria-hidden="true" />
                            <span>{ride.destination_campus}</span>
                          </h2>

                          <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                            <span className="inline-flex items-center gap-1.5 font-mono text-charcoal">
                              <Users className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                              {ride.available_seats} / {ride.initial_capacity} {t("seats left")}
                            </span>
                            <span className="font-mono font-bold text-campus">
                              {formatDzd(ride.base_fare_dzd)} {t("/ seat")}
                            </span>
                            {ride.pending_requests_count > 0 && (
                              <span className="rounded-full border border-campus/30 bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-campus">
                                {t(
                                  ride.pending_requests_count > 1
                                    ? "{count} pending requests"
                                    : "{count} pending request",
                                  {
                                    count: ride.pending_requests_count,
                                  }
                                )}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => loadBookingsForRide(ride.id)}
                            className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-elevated px-3.5 text-xs font-semibold text-charcoal hover:border-campus/40"
                          >
                            {isExpanded ? t("Hide requests") : t("Manage requests")}
                          </button>

                          {canModify && (
                            <>
                              <Link
                                to={`/rides/${ride.id}/edit`}
                                className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-charcoal hover:bg-elevated"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("Edit")}
                              </Link>
                              <button
                                type="button"
                                onClick={() => setCancelTarget(ride)}
                                className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-danger/35 bg-surface px-3.5 text-xs font-medium text-danger hover:bg-danger-soft"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("Cancel ride")}
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-5 border-t border-border pt-4">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                            {t("Booking requests")}
                          </h3>

                          {loadingBookingsRideId === ride.id ? (
                            <p className="mt-3 text-sm text-muted">{t("Loading requests…")}</p>
                          ) : rideBookings.length === 0 ? (
                            <div className="window-dashed mt-3 p-4 text-center text-xs text-muted">
                              {t("No students have requested seats on this ride yet.")}
                            </div>
                          ) : (
                            <div className="mt-3 space-y-2.5">
                              {rideBookings.map((b) => (
                                <div
                                  key={b.id}
                                  className="flex flex-col gap-3 rounded-panel border border-border bg-elevated/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-sage font-mono text-xs font-bold text-campus">
                                        {getInitials(b.passenger?.display_name)}
                                      </span>
                                      <span className="font-semibold text-charcoal">
                                        {b.passenger?.display_name}
                                      </span>
                                      <BookingStatusBadge status={b.status} />
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                                      <span className="font-mono">
                                        {b.seat_count} {t("seat")}
                                        {b.seat_count > 1 ? "s" : ""}
                                      </span>
                                      <span className="font-mono font-bold text-campus">
                                        {t("Total:")} {formatDzd(b.total_fare_snapshot_dzd)}
                                      </span>
                                      {b.front_seat_comfort && (
                                        <span className="inline-flex items-center gap-1 font-medium text-campus">
                                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                          {t("Front Seat Comfort")}
                                        </span>
                                      )}
                                    </div>
                                    {b.passenger_note && (
                                      <p className="text-xs italic text-muted">
                                        &ldquo;{b.passenger_note}&rdquo;
                                      </p>
                                    )}
                                  </div>

                                  {b.status === "PENDING" && (
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={actionBusyId === b.id}
                                        onClick={() => handleDecision(b.id, ride.id, "reject")}
                                        className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-charcoal hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                                      >
                                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                                        {t("Decline")}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          actionBusyId === b.id ||
                                          ride.available_seats < b.seat_count
                                        }
                                        onClick={() => handleDecision(b.id, ride.id, "accept")}
                                        title={
                                          ride.available_seats < b.seat_count
                                            ? t("Not enough seats remaining")
                                            : t("Accept request and reserve seats")
                                        }
                                        className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-onforest hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                        {actionBusyId === b.id ? "Updating…" : t("Accept")}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </WindowFrame>
                  );
                })}
              </div>
            )}
          </div>

          {/* Window 2: Completed & past trips (matches Dossiers papiers ouverts) */}
          <div className="window-shell p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-white">{t("Completed & past trips")}</h2>
              <div className="flex items-center gap-2 text-xs text-white/45">
                <button
                  type="button"
                  onClick={() => setTab("completed")}
                  className={tab === "completed" ? "text-[#F8C2D6]" : "hover:text-white"}
                >
                  {t("Past (")}
                  {completedRides.length})
                </button>
                <span>&middot;</span>
                <button
                  type="button"
                  onClick={() => setTab("cancelled")}
                  className={tab === "cancelled" ? "text-[#F8C2D6]" : "hover:text-white"}
                >
                  {t("Cancelled (")}
                  {cancelledRides.length})
                </button>
              </div>
            </div>

            {historyRides.length === 0 ? (
              <div className="window-dashed flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="window-icon-badge inline-flex h-10 w-10 items-center justify-center text-white/45">
                  <Car className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-medium text-white">{t("No archived trips")}</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/40">
                  {t("Completed or cancelled student carpools are stored here automatically.")}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {historyRides.slice(0, 3).map((ride) => (
                  <div
                    key={ride.id}
                    className="window-row flex items-center justify-between px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-white">
                        {ride.departure_location} → {ride.destination_campus}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-white/45">
                        {formatRideDateTime(ride.departure_at).full}
                      </p>
                    </div>
                    <RideStatusBadge status={ride.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side Bento Stack (Exact DiarCare "À faire" + "Prochains rendez-vous") */}
        <aside className="min-w-0 space-y-5">
          <div className="window-shell p-6">
            <h2 className="text-sm font-medium text-white">{t("Action queue")}</h2>
            <div className="mt-4 space-y-2.5">
              <div className="window-row flex items-center justify-between px-4 py-3 text-xs">
                <span className="flex items-center gap-3 text-white">
                  <span className="window-icon-badge inline-flex h-8 w-8 items-center justify-center text-white/55">
                    <Inbox className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="font-semibold">{pendingRequestsTotal}</strong>{" "}
                    {t(
                      pendingRequestsTotal === 1
                        ? "pending request to review"
                        : "pending requests to review"
                    )}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-white/35" aria-hidden="true" />
              </div>

              <Link
                to="/publish"
                className="window-row flex items-center justify-between px-4 py-3 text-xs text-white transition-colors hover:bg-white/[0.05]"
              >
                <span className="flex items-center gap-3">
                  <span className="window-icon-badge inline-flex h-8 w-8 items-center justify-center text-white/55">
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t("Publish new corridor trip")}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-white/35" aria-hidden="true" />
              </Link>

              <Link
                to="/explore"
                className="window-row flex items-center justify-between px-4 py-3 text-xs text-white transition-colors hover:bg-white/[0.05]"
              >
                <span className="flex items-center gap-3">
                  <span className="window-icon-badge inline-flex h-8 w-8 items-center justify-center text-white/55">
                    <Car className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="font-semibold">{openSeatsTotal}</strong>{" "}
                    {t("open corridor seats")}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-white/35" aria-hidden="true" />
              </Link>

              <Link
                to="/profile"
                className="window-row flex items-center justify-between px-4 py-3 text-xs text-white transition-colors hover:bg-white/[0.05]"
              >
                <span className="flex items-center gap-3">
                  <span className="window-icon-badge inline-flex h-8 w-8 items-center justify-center text-white/55">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t("Verify campus vehicle profile")}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-white/35" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="window-shell p-6">
            <h2 className="text-sm font-medium text-white">{t("Next departures")}</h2>
            {upcomingRides.length === 0 ? (
              <div className="window-dashed mt-4 flex flex-col items-center justify-center px-5 py-10 text-center">
                <span className="window-icon-badge inline-flex h-9 w-9 items-center justify-center text-white/45">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-xs text-white/40">
                  {t("No scheduled corridor departures yet.")}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {upcomingRides.slice(0, 3).map((r) => (
                  <Link
                    key={`next-${r.id}`}
                    to={`/rides/${r.id}`}
                    className="window-row flex items-center justify-between px-4 py-3 text-xs transition-colors hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">
                        {r.departure_location} → {r.destination_campus}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-white/45">
                        {formatRideDateTime(r.departure_at).full}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-[#F8C2D6]"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <ModalDialog
        open={Boolean(cancelTarget)}
        onClose={() => !cancellingRide && setCancelTarget(null)}
        title={t("Cancel this ride?")}
        description={t(
          "Cancelling a ride notifies all pending and confirmed passengers and cannot be undone."
        )}
        closeOnBackdrop={!cancellingRide}
      >
        <div className="space-y-4 text-sm">
          {cancelTarget && (
            <p className="rounded-panel border border-border bg-elevated/70 p-3.5 font-medium text-charcoal">
              {cancelTarget.departure_location} → {cancelTarget.destination_campus} (
              {formatRideDateTime(cancelTarget.departure_at).full})
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={cancellingRide}
              onClick={() => setCancelTarget(null)}
              className="btn-press min-h-[44px] rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
            >
              {t("Keep ride")}
            </button>
            <button
              type="button"
              disabled={cancellingRide}
              onClick={handleCancelRide}
              className="btn-press min-h-[44px] rounded-full bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {cancellingRide ? "Cancelling…" : t("Confirm cancellation")}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
