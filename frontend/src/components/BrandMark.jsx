export function BrandMark({ compact = false }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
      >
        <defs>
          <linearGradient
            id="brandPinkGrad"
            x1="6"
            y1="28"
            x2="30"
            y2="8"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F5B6CE" />
            <stop offset="55%" stopColor="#FAD4E3" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient
            id="brandEdgeGrad"
            x1="0"
            y1="0"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F8C2D6" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#F5B6CE" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="10.25"
          fill="#070709"
          stroke="url(#brandEdgeGrad)"
          strokeWidth="1.5"
        />
        <path
          d="M23.5 11.2C21.2 9.4 17.6 9.3 14.8 11.1C11.4 13.3 10.2 18.0 12.1 21.8C13.7 25.0 17.4 26.5 21.2 25.4"
          stroke="url(#brandPinkGrad)"
          strokeWidth="2.35"
          strokeLinecap="round"
        />
        <path
          d="M9.5 23.2C13.2 22.8 15.8 19.6 18.2 16.5C20.2 13.9 22.4 12.0 26.2 11.4"
          stroke="#F5B6CE"
          strokeWidth="2.05"
          strokeLinecap="round"
        />
        <circle cx="9.5" cy="23.2" r="2.2" fill="#F5B6CE" />
        <path d="M26.2 8.9L27.5 11.4L26.2 13.9L24.9 11.4L26.2 8.9Z" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="whitespace-nowrap font-heading text-[15px] font-extrabold tracking-[-0.03em] text-charcoal sm:text-lg">
          CoVoit<span className="text-campus">Campus</span>
        </span>
      )}
    </span>
  );
}
