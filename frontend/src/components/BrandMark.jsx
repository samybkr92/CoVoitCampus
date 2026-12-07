export function BrandMark({ compact = false }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="h-7 w-7 shrink-0 sm:h-8 sm:w-8"
      >
        <rect
          width="32"
          height="32"
          rx="9"
          className="fill-forest dark:fill-elevated"
          stroke="currentColor"
          strokeOpacity="0.18"
        />
        <path
          d="M8.5 21.5C8.5 16.5 14 16.5 16 14C18 11.5 18.5 10.5 23.5 10.5"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="8.5" cy="21.5" r="3" fill="#F59E0B" />
        <circle cx="23.5" cy="10.5" r="3" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="whitespace-nowrap font-heading text-[15px] font-extrabold tracking-tight text-charcoal sm:text-lg">
          CoVoit<span className="text-campus">Campus</span>
        </span>
      )}
    </span>
  );
}
