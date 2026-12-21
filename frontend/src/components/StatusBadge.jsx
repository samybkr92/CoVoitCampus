import { CheckCircle2, Clock, Slash, Users, XCircle } from "lucide-react";
import { useI18n } from "../i18n/I18nContext";

const RIDE_STATUS_META = {
  PUBLISHED: {
    label: "Open",
    classes: "bg-sage text-campus border-campus/30",
    Icon: CheckCircle2,
  },
  FULL: {
    label: "Full",
    classes: "bg-amberbrand-soft text-charcoal border-amberbrand/35",
    Icon: Users,
  },
  COMPLETED: {
    label: "Completed",
    classes: "bg-elevated text-muted border-border",
    Icon: CheckCircle2,
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-danger-soft text-danger border-danger/30",
    Icon: Slash,
  },
};

const BOOKING_STATUS_META = {
  PENDING: {
    label: "Pending driver review",
    classes: "bg-amberbrand-soft text-charcoal border-amberbrand/40",
    Icon: Clock,
  },
  ACCEPTED: {
    label: "Confirmed",
    classes: "bg-success-soft text-success border-success/35",
    Icon: CheckCircle2,
  },
  REJECTED: {
    label: "Declined",
    classes: "bg-danger-soft text-danger border-danger/30",
    Icon: XCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-elevated text-muted border-border",
    Icon: Slash,
  },
};

export function RideStatusBadge({ status }) {
  const { t } = useI18n();
  const meta = RIDE_STATUS_META[status] || RIDE_STATUS_META.PUBLISHED;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t(meta.label)}</span>
    </span>
  );
}

export function BookingStatusBadge({ status }) {
  const { t } = useI18n();
  const meta = BOOKING_STATUS_META[status] || BOOKING_STATUS_META.PENDING;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t(meta.label)}</span>
    </span>
  );
}
