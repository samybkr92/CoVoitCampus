import { Link } from "react-router-dom";
import { ArrowUpRight, Calendar, Clock, MapPin, ShieldCheck, Users } from "lucide-react";
import { formatDzd, formatRideDateTime, getInitials } from "../lib/format";
import { RideStatusBadge } from "./StatusBadge";

export function RideCard({ ride }) {
  const dt = formatRideDateTime(ride.departure_at);

  return (
    <article className="window-shell card-interactive overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className="min-w-0 flex-1 space-y-3.5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-elevated/70 px-2.5 py-1 font-mono font-medium text-charcoal">
                <Calendar className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                {dt.date}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-charcoal">
                <Clock className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                {dt.time}
              </span>
              {ride.distance_km && (
                <span className="inline-flex items-center gap-1 font-mono text-muted">
                  <MapPin className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                  {Number(ride.distance_km).toFixed(0)} km
                </span>
              )}
            </div>
            <RideStatusBadge status={ride.status} />
          </div>

          <div>
            <h3 className="flex flex-wrap items-center gap-2 font-heading text-lg font-bold tracking-tight text-charcoal sm:text-xl">
              <span>{ride.departure_location}</span>
              <span className="text-campus" aria-hidden="true">
                →
              </span>
              <span>{ride.destination_campus}</span>
            </h3>
            {ride.waypoints && ride.waypoints.length > 0 && (
              <p className="mt-1 text-xs text-muted">Stops: {ride.waypoints.join(" · ")}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/80 pt-3 text-sm">
            <div className="flex items-center gap-2">
              {ride.driver?.avatar_url ? (
                <img
                  src={ride.driver.avatar_url}
                  alt={ride.driver.display_name}
                  className="h-7 w-7 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-elevated font-mono text-[11px] font-bold text-campus">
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
              </span>
              <span className="text-muted">open</span>
            </span>

            {ride.comfort_available && (
              <span className="inline-flex items-center gap-1 rounded-full border border-campus/25 bg-sage px-2.5 py-0.5 text-xs font-medium text-campus">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Front +{formatDzd(ride.comfort_surcharge_preview_dzd)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border bg-elevated/35 px-5 py-4 sm:w-52 sm:flex-col sm:items-end sm:justify-between sm:border-l sm:border-t-0">
          <div className="text-left sm:text-right">
            <p className="font-mono text-2xl font-bold tracking-tight text-campus">
              {formatDzd(ride.base_fare_dzd)}
            </p>
            <p className="text-xs text-muted">per seat</p>
          </div>
          <Link
            to={`/rides/${ride.id}`}
            className="btn-press inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-onforest hover:bg-forest-hover sm:w-full"
          >
            <span>View &amp; book</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
