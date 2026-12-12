import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Car, Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { ROLE_META, getAccountRole } from "../lib/roles";
import { RoleSwitchDialog } from "./RoleSwitchDialog";

/**
 * Requires a signed-in student. Pass `role` ("driver" | "passenger") to also
 * require that active role; wrong-role visitors get a clear explanation and a
 * one-tap switch instead of a page that fails with API errors.
 */
export function ProtectedRoute({ children, role }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6" aria-busy="true">
        <div className="h-40 animate-pulse rounded-card border border-border bg-white" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (role && getAccountRole(user) !== role) {
    return <WrongRole required={role} />;
  }

  return children;
}

function WrongRole({ required }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const needsDriver = required === "driver";
  const meta = ROLE_META[required];
  const Icon = needsDriver ? Car : Ticket;
  const other = needsDriver ? ROLE_META.passenger : ROLE_META.driver;

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-5 py-16 text-center text-white">
      <span
        className="grid h-14 w-14 place-items-center rounded-2xl"
        style={{ background: meta.accentSoft, color: meta.accent }}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="font-wide mt-5 text-2xl font-semibold tracking-tight">
        {needsDriver ? t("This page is for drivers") : t("This page is for passengers")}
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/60">
        {needsDriver
          ? t(
              "You are in Passenger mode. Switch to Driver mode to publish rides and manage booking requests."
            )
          : t(
              "You are in Driver mode. Switch to Passenger mode to book seats and track your bookings."
            )}
      </p>
      <div className="mt-7 flex w-full max-w-xs flex-col gap-2.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-press min-h-[48px] rounded-2xl text-sm font-semibold"
          style={{ background: meta.accent, color: meta.ink }}
        >
          {needsDriver ? t("Switch to Driver") : t("Switch to Passenger")}
        </button>
        <Link
          to={other.home}
          className="btn-press inline-flex min-h-[46px] items-center justify-center rounded-2xl bg-white/[0.07] text-sm font-medium ring-1 ring-white/10"
        >
          {t("Back to my workspace")}
        </Link>
      </div>
      {open && <RoleSwitchDialog target={required} onClose={() => setOpen(false)} />}
    </div>
  );
}
