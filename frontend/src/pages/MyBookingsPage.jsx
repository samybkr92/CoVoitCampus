import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Slash,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDzd, formatRideDateTime } from "../lib/format";
import { ModalDialog } from "../components/ModalDialog";
import { BookingStatusBadge } from "../components/StatusBadge";
import WindowFrame from "../components/WindowFrame";
import { useI18n } from "../i18n/I18nContext";

const STATUS_EXPLANATION = {
  PENDING: "Waiting for the driver to review and reserve your seat(s).",
  ACCEPTED: "Confirmed. Your seat(s) and fare snapshot are locked for this ride.",
  REJECTED: "The driver declined this request. You can search other rides on this route.",
  CANCELLED: "This booking was cancelled and is no longer active.",
};

export function MyBookingsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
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
      setError(err.message || t("Could not load your bookings."));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (user && !user.can_ride) {
      setLoading(false);
      return;
    }
    loadBookings();
  }, [loadBookings, user]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.cancelBooking(cancelTarget.id);
      showToast(t("Booking cancelled."));
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      showToast(err.message || t("Could not cancel booking."), "error");
    } finally {
      setCancelling(false);
    }
  };

  const pendingCount = bookings.filter((b) => b.status === "PENDING").length;
  const acceptedBookings = bookings.filter((b) => b.status === "ACCEPTED");
  const confirmedSeats = acceptedBookings.reduce((acc, b) => acc + Number(b.seat_count || 0), 0);

  if (user && !user.can_ride) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <WindowFrame title={t("Passenger role required")}>
          <h1 className="font-wide text-2xl font-semibold text-white">
            {t("Your account is currently registered as a Driver")}
          </h1>
          <p className="mt-2 text-sm text-white/45">
            {t(
              "Drivers cannot book seats as passengers at the same time. Manage your published trips on the Driver Dashboard, or switch your active role inside Profile."
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/my-rides"
              className="btn-press inline-flex min-h-[42px] items-center rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB]"
            >
              {t("Go to Driver Dashboard")}
            </Link>
            <Link
              to="/profile"
              className="btn-press inline-flex min-h-[42px] items-center rounded-full bg-white/[0.06] px-5 text-sm font-medium text-white ring-1 ring-white/15 hover:bg-white/[0.1]"
            >
              {t("Switch role in Profile")}
            </Link>
          </div>
        </WindowFrame>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div>
        <h1 className="font-wide text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
          {t("My bookings")}
        </h1>
        <p className="mt-1 text-sm text-white/45">
          {t("Track seat confirmations, saved DZD fare snapshots, and cancellation deadlines.")}
        </p>
      </div>

      {/* 4 KPI Stat Cards (Exact DiarCare Proportions & Wide Digits) */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: t("Total requests"), value: bookings.length, Icon: BookmarkCheck },
          { label: t("Pending review"), value: pendingCount, Icon: Clock },
          { label: t("Confirmed trips"), value: acceptedBookings.length, Icon: CheckCircle2 },
          { label: t("Confirmed seats"), value: confirmedSeats, Icon: Users },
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

      <div className="mt-6 space-y-4">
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
              <p className="font-semibold text-charcoal">{t("Could not load bookings")}</p>
              <p className="mt-0.5 text-muted">{error}</p>
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <WindowFrame bodyClassName="p-5 sm:p-6">
            <div className="window-dashed flex flex-col items-center justify-center px-6 py-10 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-elevated text-muted">
                <BookmarkCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-heading text-base font-bold text-charcoal">
                {t("No seat requests yet")}
              </h2>
              <p className="mt-1 max-w-sm text-xs text-muted">
                {t("Browse available student carpools from nearby towns to your campus.")}
              </p>
              <Link
                to="/explore"
                className="btn-press mt-4 inline-flex min-h-[40px] items-center rounded-full bg-forest px-5 text-xs font-semibold text-onforest"
              >
                {t("Find a ride")}
              </Link>
            </div>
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
                      <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-bold text-charcoal">
                        <Link to={`/rides/${b.ride.id}`} className="hover:text-campus">
                          {b.ride.departure_location}
                        </Link>
                        <ArrowRight className="h-4 w-4 text-campus" aria-hidden="true" />
                        <Link to={`/rides/${b.ride.id}`} className="hover:text-campus">
                          {b.ride.destination_campus}
                        </Link>
                      </h2>
                    )}

                    <p className="text-xs text-muted">{t(STATUS_EXPLANATION[b.status])}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                      <span>
                        {t("Driver:")}{" "}
                        <strong className="text-charcoal">{b.ride?.driver?.display_name}</strong>
                      </span>
                      <span>
                        {t("Seats:")}{" "}
                        <strong className="font-mono text-charcoal">{b.seat_count}</strong>
                      </span>
                      {b.front_seat_comfort && (
                        <span className="inline-flex items-center gap-1 font-medium text-campus">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("Front Seat Comfort (+")}
                          {formatDzd(b.comfort_surcharge_snapshot_dzd)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 border-t border-border pt-3 md:items-end md:border-t-0 md:pt-0">
                    <div className="md:text-right">
                      <p className="font-mono text-xl font-bold text-campus">
                        {formatDzd(b.total_fare_snapshot_dzd)}
                      </p>
                      <p className="text-xs text-muted">
                        {t("Saved fare ({base} base{comfort})", {
                          base: formatDzd(b.base_fare_snapshot_dzd),
                          comfort:
                            Number(b.comfort_surcharge_snapshot_dzd) > 0
                              ? ` + ${formatDzd(b.comfort_surcharge_snapshot_dzd)} ${t("comfort")}`
                              : "",
                        })}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.ride && (
                        <Link
                          to={`/rides/${b.ride.id}`}
                          className="btn-press inline-flex min-h-[38px] items-center rounded-full border border-border bg-surface px-4 text-xs font-semibold text-charcoal hover:bg-elevated"
                        >
                          {t("View ride")}
                        </Link>
                      )}
                      {b.can_cancel ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-danger/35 bg-surface px-4 text-xs font-semibold text-danger hover:bg-danger-soft"
                        >
                          <Slash className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("Cancel booking")}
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
        title={t("Cancel booking?")}
        description={
          cancelTarget?.status === "ACCEPTED"
            ? t("Your confirmed seat(s) will be released immediately for other students.")
            : t("This pending request will be withdrawn.")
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
                {cancelTarget.seat_count} {t("seat")}
                {cancelTarget.seat_count > 1 ? "s" : ""} &middot;{" "}
                {formatDzd(cancelTarget.total_fare_snapshot_dzd)}
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => setCancelTarget(null)}
              className="btn-press min-h-[44px] rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
            >
              {t("Keep booking")}
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleConfirmCancel}
              className="btn-press min-h-[44px] rounded-full bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {cancelling ? "Cancelling…" : t("Confirm cancellation")}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
