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

  const openSeatsTotal = upcomingRides.reduce((acc, r) => acc + Number(r.available_seats || 0), 0);
  const pendingRequestsTotal = upcomingRides.reduce(
    (acc, r) => acc + Number(r.pending_requests_count || 0),
    0
  );
  const acceptedSeatsTotal = upcomingRides.reduce(
    (acc, r) => acc + Number(r.accepted_seats_count || 0),
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            Driver dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage upcoming campus commutes, remaining seats, and incoming requests.
          </p>
        </div>
        <Link
          to="/publish"
          className="btn-press inline-flex min-h-[42px] items-center gap-2 rounded-full bg-forest px-5 text-xs font-semibold text-onforest hover:bg-forest-hover"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Publish a ride
        </Link>
      </div>

      {/* 4 KPI Stat Cards (DiarCare Dashboard Metric Row) */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: "Upcoming trips", value: upcomingRides.length, Icon: Car },
          { label: "Pending requests", value: pendingRequestsTotal, Icon: Inbox },
          { label: "Open seats", value: openSeatsTotal, Icon: Users },
          { label: "Confirmed seats", value: acceptedSeatsTotal, Icon: Check },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="window-shell p-4 sm:p-5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-elevated text-campus">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="mt-4 font-heading text-3xl font-bold tracking-tight text-charcoal">
              {loading ? "–" : value}
            </p>
            <p className="mt-1 text-xs text-muted">{label}</p>
          </div>
        ))}
      </div>

      {/* Main Content + Side Action Column */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {[
              { key: "upcoming", label: `Upcoming (${upcomingRides.length})` },
              { key: "completed", label: `Past (${completedRides.length})` },
              { key: "cancelled", label: `Cancelled (${cancelledRides.length})` },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors ${
                  tab === item.key
                    ? "bg-elevated border border-border text-campus"
                    : "text-muted hover:text-charcoal"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-3" aria-busy="true">
              {[1, 2].map((n) => (
                <div key={n} className="window-shell h-36 animate-pulse" />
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
            <WindowFrame bodyClassName="p-5 sm:p-6">
              <div className="window-dashed flex flex-col items-center justify-center px-6 py-10 text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-elevated text-muted">
                  <Inbox className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-heading text-base font-bold text-charcoal">
                  No {tab} trips yet
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted">
                  {tab === "upcoming"
                    ? "Publish your commute route to start accepting fellow students."
                    : "Trips in this status will appear here automatically."}
                </p>
                {tab === "upcoming" && (
                  <Link
                    to="/publish"
                    className="btn-press mt-4 inline-flex min-h-[40px] items-center rounded-full bg-forest px-5 text-xs font-semibold text-onforest"
                  >
                    Publish a ride
                  </Link>
                )}
              </div>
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
                          {ride.available_seats} / {ride.initial_capacity} seats left
                        </span>
                        <span className="font-mono font-bold text-campus">
                          {formatDzd(ride.base_fare_dzd)} / seat
                        </span>
                        {ride.pending_requests_count > 0 && (
                          <span className="rounded-full border border-campus/30 bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-campus">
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
                        className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-elevated px-3.5 text-xs font-semibold text-charcoal hover:border-campus/40"
                      >
                        {isExpanded ? "Hide requests" : "Manage requests"}
                      </button>

                      {canModify && (
                        <>
                          <Link
                            to={`/rides/${ride.id}/edit`}
                            className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-charcoal hover:bg-elevated"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setCancelTarget(ride)}
                            className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-danger/35 bg-surface px-3.5 text-xs font-medium text-danger hover:bg-danger-soft"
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
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Booking requests
                      </h3>

                      {loadingBookingsRideId === ride.id ? (
                        <p className="mt-3 text-sm text-muted">Loading requests…</p>
                      ) : rideBookings.length === 0 ? (
                        <div className="window-dashed mt-3 p-4 text-center text-xs text-muted">
                          No students have requested seats on this ride yet.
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
                                    {b.seat_count} seat{b.seat_count > 1 ? "s" : ""}
                                  </span>
                                  <span className="font-mono font-bold text-campus">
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
                                    className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-charcoal hover:bg-danger-soft hover:text-danger disabled:opacity-50"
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
                                    className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-onforest hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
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

        {/* Side Action Checklist Panel (DiarCare "À faire" pattern) */}
        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="window-shell p-5">
            <h2 className="font-heading text-base font-bold text-charcoal">Action items</h2>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-panel border border-border bg-elevated/60 px-3.5 py-3 text-xs">
                <span className="flex items-center gap-2.5 text-charcoal">
                  <Inbox className="h-4 w-4 text-campus" aria-hidden="true" />
                  <span>
                    <strong>{pendingRequestsTotal}</strong> pending request
                    {pendingRequestsTotal === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="font-mono text-muted">Review</span>
              </div>

              <Link
                to="/publish"
                className="flex items-center justify-between rounded-panel border border-border bg-elevated/60 px-3.5 py-3 text-xs text-charcoal transition-colors hover:border-campus/40"
              >
                <span className="flex items-center gap-2.5">
                  <PlusCircle className="h-4 w-4 text-campus" aria-hidden="true" />
                  <span>Publish next departure</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              </Link>

              <Link
                to="/profile"
                className="flex items-center justify-between rounded-panel border border-border bg-elevated/60 px-3.5 py-3 text-xs text-charcoal transition-colors hover:border-campus/40"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-campus" aria-hidden="true" />
                  <span>Verify driver profile</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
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
              className="btn-press min-h-[44px] rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
            >
              Keep ride
            </button>
            <button
              type="button"
              disabled={cancellingRide}
              onClick={handleCancelRide}
              className="btn-press min-h-[44px] rounded-full bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {cancellingRide ? "Cancelling…" : "Confirm cancellation"}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
