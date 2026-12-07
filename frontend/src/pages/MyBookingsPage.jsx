import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  ShieldCheck,
  Slash,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDzd, formatRideDateTime } from "../lib/format";
import { ModalDialog } from "../components/ModalDialog";
import { BookingStatusBadge } from "../components/StatusBadge";
import WindowFrame from "../components/WindowFrame";

const STATUS_EXPLANATION = {
  PENDING: "Waiting for the driver to review and reserve your seat(s).",
  ACCEPTED: "Confirmed. Your seat(s) and fare snapshot are locked for this ride.",
  REJECTED: "The driver declined this request. You can search other rides on this route.",
  CANCELLED: "This booking was cancelled and is no longer active.",
};

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.myBookings();
      setBookings(data || []);
    } catch (err) {
      setError(err.message || "Could not load your bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.cancelBooking(cancelTarget.id);
      showToast("Booking cancelled.");
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      showToast(err.message || "Could not cancel booking.", "error");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
            My bookings
          </h1>
          <p className="mt-1 text-sm text-muted">
            Track request confirmations, saved DZD fare snapshots, and cancellation eligibility.
          </p>
        </div>
        <Link
          to="/explore"
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-control bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-hover"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          Explore rides
        </Link>
      </div>

      <div className="mt-6 space-y-4">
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
              <p className="font-semibold text-charcoal">Could not load bookings</p>
              <p className="mt-0.5 text-muted">{error}</p>
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <WindowFrame title="No Bookings" bodyClassName="p-8 text-center">
            <h2 className="font-heading text-lg font-bold text-charcoal">
              You have not requested any rides yet
            </h2>
            <p className="mt-1 text-sm text-muted">
              Browse available rides from nearby towns to your university campus.
            </p>
            <Link
              to="/explore"
              className="btn-press mt-4 inline-flex min-h-[44px] items-center rounded-control bg-forest px-5 text-sm font-semibold text-white"
            >
              Find a ride
            </Link>
          </WindowFrame>
        ) : (
          bookings.map((b) => {
            const dt = formatRideDateTime(b.ride?.departure_at);
            return (
              <WindowFrame
                key={b.id}
                title={`Reservation · ${b.id.slice(0, 6)}`}
                badge={<BookingStatusBadge status={b.status} />}
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2.5">
                    {b.ride && (
                      <div className="inline-flex items-center gap-2 font-mono text-xs font-medium text-muted">
                        <Calendar className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                        <span>{dt.date}</span>
                        <Clock className="ml-1 h-3.5 w-3.5 text-campus" aria-hidden="true" />
                        <span>{dt.time}</span>
                      </div>
                    )}

                    {b.ride && (
                      <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-extrabold text-charcoal">
                        <Link to={`/rides/${b.ride.id}`} className="hover:text-campus">
                          {b.ride.departure_location}
                        </Link>
                        <ArrowRight className="h-4 w-4 text-campus" aria-hidden="true" />
                        <Link to={`/rides/${b.ride.id}`} className="hover:text-campus">
                          {b.ride.destination_campus}
                        </Link>
                      </h2>
                    )}

                    <p className="text-xs text-muted">{STATUS_EXPLANATION[b.status]}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                      <span>
                        Driver:{" "}
                        <strong className="text-charcoal">{b.ride?.driver?.display_name}</strong>
                      </span>
                      <span>
                        Seats: <strong className="font-mono text-charcoal">{b.seat_count}</strong>
                      </span>
                      {b.front_seat_comfort && (
                        <span className="inline-flex items-center gap-1 font-medium text-campus">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Front Seat Comfort (+{formatDzd(b.comfort_surcharge_snapshot_dzd)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 border-t border-border pt-3 md:items-end md:border-t-0 md:pt-0">
                    <div className="md:text-right">
                      <p className="font-mono text-xl font-bold text-forest dark:text-campus">
                        {formatDzd(b.total_fare_snapshot_dzd)}
                      </p>
                      <p className="text-xs text-muted">
                        Saved fare ({formatDzd(b.base_fare_snapshot_dzd)} base
                        {Number(b.comfort_surcharge_snapshot_dzd) > 0
                          ? ` + ${formatDzd(b.comfort_surcharge_snapshot_dzd)} comfort`
                          : ""}
                        )
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.ride && (
                        <Link
                          to={`/rides/${b.ride.id}`}
                          className="btn-press inline-flex min-h-[40px] items-center rounded-control border border-border bg-surface px-3.5 text-xs font-semibold text-charcoal hover:bg-elevated"
                        >
                          View ride
                        </Link>
                      )}
                      {b.can_cancel ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-danger/35 bg-surface px-3.5 text-xs font-semibold text-danger hover:bg-danger-soft"
                        >
                          <Slash className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel booking
                        </button>
                      ) : (
                        b.cancellation_policy_note &&
                        (b.status === "PENDING" || b.status === "ACCEPTED") && (
                          <span className="text-[11px] text-muted">
                            {b.cancellation_policy_note}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </WindowFrame>
            );
          })
        )}
      </div>

      <ModalDialog
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        title="Cancel booking?"
        description={
          cancelTarget?.status === "ACCEPTED"
            ? "Your confirmed seat(s) will be released immediately for other students."
            : "This pending request will be withdrawn."
        }
        closeOnBackdrop={!cancelling}
      >
        <div className="space-y-4 text-sm">
          {cancelTarget?.ride && (
            <div className="rounded-panel border border-border bg-elevated/70 p-3.5">
              <p className="font-semibold text-charcoal">
                {cancelTarget.ride.departure_location} → {cancelTarget.ride.destination_campus}
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted">
                {cancelTarget.seat_count} seat{cancelTarget.seat_count > 1 ? "s" : ""} &middot;{" "}
                {formatDzd(cancelTarget.total_fare_snapshot_dzd)}
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => setCancelTarget(null)}
              className="btn-press min-h-[44px] rounded-control border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
            >
              Keep booking
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleConfirmCancel}
              className="btn-press min-h-[44px] rounded-control bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {cancelling ? "Cancelling…" : "Confirm cancellation"}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
