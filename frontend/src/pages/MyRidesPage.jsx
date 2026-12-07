import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Pencil,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDzd, formatRideDateTime, getInitials } from "../lib/format";
import { ModalDialog } from "../components/ModalDialog";
import { BookingStatusBadge, RideStatusBadge } from "../components/StatusBadge";
import WindowFrame from "../components/WindowFrame";

export function MyRidesPage() {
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
      setError(err.message || "Could not load your rides.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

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
      showToast(err.message || "Could not load booking requests.", "error");
    } finally {
      setLoadingBookingsRideId(null);
    }
  };

  const handleDecision = async (bookingId, rideId, decision) => {
    setActionBusyId(bookingId);
    try {
      if (decision === "accept") {
        await api.acceptBooking(bookingId);
        showToast("Booking accepted and seats updated.");
      } else {
        await api.rejectBooking(bookingId);
        showToast("Booking request declined.", "info");
      }
      const [updatedBookings, updatedRides] = await Promise.all([
        api.rideBookings(rideId),
        api.myRides(),
      ]);
      setBookingsByRide((prev) => ({ ...prev, [rideId]: updatedBookings }));
      setRides(updatedRides);
    } catch (err) {
      showToast(err.message || "Could not update booking request.", "error");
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
      showToast("Ride cancelled.");
      setCancelTarget(null);
      await loadRides();
    } catch (err) {
      showToast(err.message || "Could not cancel ride.", "error");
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

  const visibleRides =
    tab === "upcoming" ? upcomingRides : tab === "completed" ? completedRides : cancelledRides;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
            My published rides
          </h1>
          <p className="mt-1 text-sm text-muted">
            Review passenger requests, manage remaining seats, and update upcoming trips.
          </p>
        </div>
        <Link
          to="/publish"
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-control bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-hover"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Publish a ride
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { key: "upcoming", label: `Upcoming (${upcomingRides.length})` },
          { key: "completed", label: `Past / Completed (${completedRides.length})` },
          { key: "cancelled", label: `Cancelled (${cancelledRides.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`min-h-[40px] rounded-control px-4 text-sm font-medium transition-colors ${
              tab === item.key
                ? "bg-sage text-forest dark:text-campus font-semibold"
                : "text-muted hover:bg-surface hover:text-charcoal"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-window border border-border bg-surface"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-panel border border-danger/35 bg-danger-soft p-5 text-sm"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 text-danger" aria-hidden="true" />
            <div>
              <p className="font-semibold text-charcoal">Could not load your rides</p>
              <p className="mt-0.5 text-muted">{error}</p>
            </div>
          </div>
        ) : visibleRides.length === 0 ? (
          <WindowFrame title="No Trips" bodyClassName="p-8 text-center">
            <p className="font-heading text-lg font-bold text-charcoal">No {tab} rides yet</p>
            <p className="mt-1 text-sm text-muted">
              {tab === "upcoming"
                ? "Publish your daily commute to share fuel costs with fellow students."
                : "Rides in this category will appear here automatically."}
            </p>
            {tab === "upcoming" && (
              <Link
                to="/publish"
                className="btn-press mt-4 inline-flex min-h-[44px] items-center rounded-control bg-forest px-5 text-sm font-semibold text-white"
              >
                Publish your first ride
              </Link>
            )}
          </WindowFrame>
        ) : (
          visibleRides.map((ride) => {
            const dt = formatRideDateTime(ride.departure_at);
            const isExpanded = expandedRideId === ride.id;
            const rideBookings = bookingsByRide[ride.id] || [];
            const canModify = ride.status === "PUBLISHED" || ride.status === "FULL";

            return (
              <WindowFrame
                key={ride.id}
                title={`Trip · ${ride.id.slice(0, 6)}`}
                badge={<RideStatusBadge status={ride.status} />}
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
                      <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                        <Calendar className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                        {dt.date}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                        <Clock className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                        {dt.time}
                      </span>
                    </div>

                    <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-extrabold text-charcoal">
                      <span>{ride.departure_location}</span>
                      <ArrowRight className="h-4 w-4 text-campus" aria-hidden="true" />
                      <span>{ride.destination_campus}</span>
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
                      <span className="inline-flex items-center gap-1.5 font-mono text-charcoal">
                        <Users className="h-4 w-4 text-campus" aria-hidden="true" />
                        {ride.available_seats} / {ride.initial_capacity} seats left
                      </span>
                      <span className="font-mono font-bold text-forest dark:text-campus">
                        {formatDzd(ride.base_fare_dzd)} / seat
                      </span>
                      {ride.pending_requests_count > 0 && (
                        <span className="rounded-full border border-amberbrand/40 bg-amberbrand-soft px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                          {ride.pending_requests_count} pending request
                          {ride.pending_requests_count > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadBookingsForRide(ride.id)}
                      className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-control border border-border bg-elevated/70 px-3.5 text-sm font-medium text-charcoal hover:bg-sage/50"
                    >
                      {isExpanded ? "Hide requests" : "Manage requests"}
                    </button>

                    {canModify && (
                      <>
                        <Link
                          to={`/rides/${ride.id}/edit`}
                          className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-charcoal hover:bg-elevated"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(ride)}
                          className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-control border border-danger/35 bg-surface px-3.5 text-sm font-medium text-danger hover:bg-danger-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel ride
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 border-t border-border pt-4">
                    <h3 className="text-sm font-semibold text-charcoal">
                      Booking requests for this ride
                    </h3>

                    {loadingBookingsRideId === ride.id ? (
                      <p className="mt-3 text-sm text-muted">Loading requests…</p>
                    ) : rideBookings.length === 0 ? (
                      <p className="mt-2 text-sm text-muted">
                        No students have requested seats on this ride yet.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {rideBookings.map((b) => (
                          <div
                            key={b.id}
                            className="flex flex-col gap-3 rounded-panel border border-border bg-elevated/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sage text-xs font-bold text-forest dark:text-campus">
                                  {getInitials(b.passenger?.display_name)}
                                </span>
                                <span className="font-semibold text-charcoal">
                                  {b.passenger?.display_name}
                                </span>
                                <BookingStatusBadge status={b.status} />
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                                <span className="font-mono">
                                  {b.seat_count} seat{b.seat_count > 1 ? "s" : ""}
                                </span>
                                <span className="font-mono font-bold text-forest dark:text-campus">
                                  Total: {formatDzd(b.total_fare_snapshot_dzd)}
                                </span>
                                {b.front_seat_comfort && (
                                  <span className="inline-flex items-center gap-1 font-medium text-campus">
                                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    Front Seat Comfort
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
                                  className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 text-xs font-semibold text-charcoal hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  Decline
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    actionBusyId === b.id || ride.available_seats < b.seat_count
                                  }
                                  onClick={() => handleDecision(b.id, ride.id, "accept")}
                                  title={
                                    ride.available_seats < b.seat_count
                                      ? "Not enough seats remaining"
                                      : "Accept request and reserve seats"
                                  }
                                  className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-control bg-forest px-4 text-xs font-semibold text-white hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  {actionBusyId === b.id ? "Updating…" : "Accept"}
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
          })
        )}
      </div>

      <ModalDialog
        open={Boolean(cancelTarget)}
        onClose={() => !cancellingRide && setCancelTarget(null)}
        title="Cancel this ride?"
        description="Cancelling a ride notifies all pending and confirmed passengers and cannot be undone."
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
              className="btn-press min-h-[44px] rounded-control border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
            >
              Keep ride
            </button>
            <button
              type="button"
              disabled={cancellingRide}
              onClick={handleCancelRide}
              className="btn-press min-h-[44px] rounded-control bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {cancellingRide ? "Cancelling…" : "Confirm cancellation"}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
