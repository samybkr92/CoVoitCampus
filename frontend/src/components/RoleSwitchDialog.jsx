import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Car, Loader2, Ticket, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useI18n } from "../i18n/I18nContext";
import { ROLE_META, roleToApi } from "../lib/roles";

const BLOCKERS = {
  active_rides_prevent_role_switch: {
    message: "Cancel your active published rides before switching to Passenger.",
    to: "/my-rides",
    cta: "Open my rides",
  },
  active_bookings_prevent_role_switch: {
    message: "Cancel your pending or confirmed bookings before switching to Driver.",
    to: "/my-bookings",
    cta: "Open my bookings",
  },
};

/**
 * Confirm + perform a Driver <-> Passenger switch for a signed-in account.
 * Surfaces the API's "you still have active rides/bookings" rule with a direct
 * link to the page where the person can resolve it.
 */
export function RoleSwitchDialog({ target, onClose }) {
  const { t } = useI18n();
  const { updateProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const confirmRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [blocker, setBlocker] = useState(null);
  const [error, setError] = useState("");

  const toDriver = target === "driver";
  const meta = ROLE_META[target];
  const Icon = toDriver ? Car : Ticket;

  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const confirm = async () => {
    setBusy(true);
    setError("");
    setBlocker(null);
    try {
      await updateProfile({ role: roleToApi(target) });
      showToast(toDriver ? t("You are now in Driver mode.") : t("You are now in Passenger mode."));
      onClose();
      navigate(meta.home);
    } catch (err) {
      const known = BLOCKERS[err?.code];
      if (known) setBlocker(known);
      else setError(err?.message || t("Could not switch role. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const points = toDriver
    ? [
        "Publish rides and set your price and seats.",
        "Accept or decline booking requests.",
        "You can't book seats while in Driver mode.",
      ]
    : [
        "Search rides and book seats.",
        "Track your bookings in one place.",
        "You can't publish rides while in Passenger mode.",
      ];

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-switch-title"
        className="w-full max-w-md rounded-3xl bg-[#0E0E10] p-6 text-white ring-1 ring-white/10"
      >
        <div className="flex items-start justify-between gap-4">
          <span
            className="grid h-11 w-11 place-items-center rounded-2xl"
            style={{ background: meta.accentSoft, color: meta.accent }}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t("Close")}
            className="grid h-9 w-9 place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2 id="role-switch-title" className="font-wide mt-4 text-xl font-semibold tracking-tight">
          {toDriver ? t("Switch to Driver mode?") : t("Switch to Passenger mode?")}
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-white/65">
          {points.map((p) => (
            <li key={p} className="flex gap-2.5">
              <span
                className="mt-[7px] h-1 w-1 shrink-0 rounded-full"
                style={{ background: meta.accent }}
              />
              <span>{t(p)}</span>
            </li>
          ))}
        </ul>

        {(blocker || error) && (
          <div
            role="alert"
            className="mt-4 flex gap-2.5 rounded-2xl bg-red-500/10 p-3.5 text-sm text-red-200 ring-1 ring-red-400/25"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p>{blocker ? t(blocker.message) : error}</p>
              {blocker && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(blocker.to);
                  }}
                  className="mt-1.5 font-semibold text-white underline underline-offset-4"
                >
                  {t(blocker.cta)}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn-press min-h-[46px] rounded-2xl bg-white/[0.07] text-sm font-medium ring-1 ring-white/10 transition-colors hover:bg-white/10"
          >
            {t("Cancel")}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={confirm}
            disabled={busy}
            className="btn-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-opacity disabled:opacity-70"
            style={{ background: meta.accent, color: meta.ink }}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {toDriver ? t("Switch to Driver") : t("Switch to Passenger")}
          </button>
        </div>
      </div>
    </div>
  );
}
