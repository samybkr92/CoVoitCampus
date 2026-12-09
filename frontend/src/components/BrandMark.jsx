import { useId } from "react";

export function BrandMark({ compact = false }) {
  const uid = useId().replace(/:/g, "");
  const rimId = `cc-rim-${uid}`;
  const glowId = `cc-glow-${uid}`;
  const laneId = `cc-lane-${uid}`;

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3">
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="h-9 w-9 shrink-0"
      >
        <defs>
          <linearGradient id={rimId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8C2D6" stopOpacity="0.72" />
            <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#F8C2D6" stopOpacity="0.52" />
          </linearGradient>
          <radialGradient
            id={glowId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(20 15) rotate(90) scale(18)"
          >
            <stop offset="0%" stopColor="#F8C2D6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#09090C" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={laneId} x1="20" y1="9" x2="20" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F8C2D6" />
          </linearGradient>
        </defs>

        {/* Outer squircle frame with machined metallic pink rim */}
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10.5"
          fill="#09090C"
          stroke={`url(#${rimId})`}
          strokeWidth="1.4"
        />
        <rect x="2.5" y="2.5" width="35" height="35" rx="9" fill={`url(#${glowId})`} />

        {/* Subtle inner architectural horizon ring */}
        <path
          d="M9.5 19.5C11 13.8 15 10.4 20 10.4C25 10.4 29 13.8 30.5 19.5"
          stroke="#F8C2D6"
          strokeOpacity="0.26"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Campus gateway apex diamond */}
        <path d="M20 6.8L22.5 9.8L20 12.8L17.5 9.8L20 6.8Z" fill="#F8C2D6" />

        {/* Converging Autoroute outer shoulder ribbons */}
        <path d="M7.8 31.2L14.8 14.4H17.8L12.6 31.2H7.8Z" fill="#FFFFFF" />
        <path d="M32.2 31.2L25.2 14.4H22.2L27.4 31.2H32.2Z" fill={`url(#${laneId})`} />

        {/* Carpool cross-bridge & dual passenger/driver nodes */}
        <path
          d="M13.6 23.6C15.6 22.1 17.7 21.5 20 21.5C22.3 21.5 24.4 22.1 26.4 23.6"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="14.5" cy="23.4" r="1.45" fill="#F8C2D6" />
        <circle cx="25.5" cy="23.4" r="1.45" fill="#FFFFFF" />

        {/* Perspective centerline dashes */}
        <rect
          x="19.25"
          y="15.2"
          width="1.5"
          height="3.1"
          rx="0.75"
          fill="#F8C2D6"
          fillOpacity="0.55"
        />
        <rect
          x="19.1"
          y="20.2"
          width="1.8"
          height="4.0"
          rx="0.9"
          fill="#F8C2D6"
          fillOpacity="0.82"
        />
        <rect x="18.9" y="26.0" width="2.2" height="5.2" rx="1.1" fill="#F8C2D6" />

        {/* Ground horizon baseline */}
        <path
          d="M7.5 32.8H32.5"
          stroke="#F8C2D6"
          strokeOpacity="0.28"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="font-wide whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.11em] text-white sm:text-[14px]">
          COVOIT<span className="text-[#F8C2D6]">CAMPUS</span>
        </span>
      )}
    </span>
  );
}
