export function BrandMark({ compact = false }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="h-8 w-8 shrink-0"
      >
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="9"
          fill="#0B0B0E"
          stroke="#F8C2D6"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <path d="M8.5 26.5L15.2 12H18L13.6 26.5H8.5Z" fill="#FFFFFF" />
        <path d="M27.5 26.5L20.8 12H18L22.4 26.5H27.5Z" fill="#F8C2D6" />
        <rect x="17.1" y="18" width="1.8" height="7" rx="0.9" fill="#F8C2D6" fillOpacity="0.85" />
        <circle cx="18" cy="8.5" r="2.2" fill="#F8C2D6" />
      </svg>
      {!compact && (
        <span className="font-display whitespace-nowrap text-[12.5px] font-bold uppercase tracking-[0.07em] text-white sm:text-[13.5px]">
          COVOIT<span className="text-[#F8C2D6]">CAMPUS</span>
        </span>
      )}
    </span>
  );
}
