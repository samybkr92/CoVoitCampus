import { MapPin, Moon, Sun, Sunset } from "lucide-react";
import { dayCycle, formatClock } from "../lib/dayCycle";
import { useI18n } from "../i18n/I18nContext";

const STOPS = [
  { key: "campus", label: "Campus", sub: "Day", Icon: Sun },
  { key: "road", label: "Autoroute", sub: "Sunset", Icon: Sunset },
  { key: "home", label: "Home", sub: "Night", Icon: Moon },
];

/**
 * Small "where are we in the journey" readout: clock + 3 stops.
 * Makes the day -> sunset -> night progression explicit (campus in daylight,
 * home at night) for both the 3D desktop scene and the phone hero.
 */
export function JourneyHud({ progress, className = "" }) {
  const { t } = useI18n();
  const norm = Math.min(1, Math.max(0, (progress - 0.05) / 0.9));
  const cycle = dayCycle(norm);
  const activeIdx = STOPS.findIndex((s) => s.key === cycle.phase);

  return (
    <div
      className={`inline-flex items-center gap-3 rounded-full bg-black/55 px-3.5 py-2 ring-1 ring-white/15 backdrop-blur-md ${className}`}
      role="status"
      aria-live="off"
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tabular-nums text-white">
        <MapPin className="h-3 w-3 text-[#F8C2D6]" aria-hidden="true" />
        {formatClock(cycle.hour)}
      </span>
      <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
      <ol className="flex items-center gap-2.5">
        {STOPS.map((s, i) => {
          const on = i === activeIdx;
          return (
            <li
              key={s.key}
              className={`flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.1em] transition-colors duration-500 ${
                on ? "text-white" : "text-white/35"
              }`}
              aria-current={on ? "step" : undefined}
            >
              <s.Icon
                className={`h-3 w-3 transition-colors duration-500 ${on ? "text-[#F8C2D6]" : "text-white/30"}`}
                aria-hidden="true"
              />
              <span className="hidden min-[400px]:inline">{t(s.label)}</span>
              <span className="min-[400px]:hidden">{t(s.sub)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
