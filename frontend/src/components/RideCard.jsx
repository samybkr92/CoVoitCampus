import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Clock, MapPin, ShieldCheck, Users } from "lucide-react";
import { formatDzd, formatRideDateTime, getInitials } from "../lib/format";
import { RideStatusBadge } from "./StatusBadge";

export function RideCard({ ride }) {
  const dt = formatRideDateTime(ride.departure_at);

  return (
    <article className="card-interactive window-shell group overflow-hidden hover:border-campus/55">
      <div className="flex flex-col sm:flex-row">
        {/* Left Main Corridor Column */}
        <div className="min-w-0 flex-1 space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
                <Calendar className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                {dt.date}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
                <Clock className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                {dt.time}
              </span>
              {ride.distance_km !== null && ride.distance_km !== undefined && (
                <span className="inline-flex items-center gap-1 text-muted">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {Number(ride.distance_km).toFixed(1)} km
                </span>
              )}
            </div>
            <RideStatusBadge status={ride.status} />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 font-heading text-lg font-bold tracking-tight text-charcoal sm:text-xl">
            <span>{ride.departure_location}</span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-campus transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
            <span>{ride.destination_campus}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-sm text-muted">
            <div className="flex items-center gap-2">
              {ride.driver?.avatar_url ? (
                <img
                  src={ride.driver.avatar_url}
                  alt={ride.driver.display_name}
                  className="h-7 w-7 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sage text-xs font-bold text-forest dark:text-campus">
                  {getInitials(ride.driver?.display_name)}
                </span>
              )}
              <span className="font-medium text-charcoal">{ride.driver?.display_name}</span>
              {ride.driver?.university && (
                <span className="hidden text-xs text-muted md:inline">
                  &middot; {ride.driver.university}
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal">
              <Users className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
              <span className="font-mono">
                {ride.available_seats}/{ride.initial_capacity}
              </span>{" "}
              seats open
            </span>

            {ride.comfort_available && (
              <span className="inline-flex items-center gap-1 rounded-full border border-campus/25 bg-sage/75 px-2.5 py-0.5 text-xs font-medium text-forest dark:text-campus">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Front Comfort (+{formatDzd(ride.comfort_surcharge_preview_dzd)})
              </span>
            )}
          </div>
        </div>

        {/* Right Ticket Stub Column (Perforated architectural split) */}
        <div className="flex items-center justify-between gap-4 border-t border-dashed border-border bg-elevated/45 px-5 py-4 sm:w-52 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
          <div className="text-left sm:text-right">
            <p className="font-mono text-2xl font-semibold text-forest dark:text-campus">
              {formatDzd(ride.base_fare_dzd)}
            </p>
            <p className="text-xs text-muted">per seat</p>
          </div>
          <Link
            to={`/rides/${ride.id}`}
            className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full bg-forest px-5 py-2 text-sm font-semibold text-white hover:bg-forest-hover sm:w-full"
          >
            Reserve seat
          </Link>
        </div>
      </div>
    </article>
  );
}
