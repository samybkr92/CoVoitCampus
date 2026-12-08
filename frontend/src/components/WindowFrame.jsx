export default function WindowFrame({
  title,
  subtitle,
  badge,
  rightSlot,
  children,
  variant = "solid",
  shape = "card",
  clipContent = false,
  className = "",
  bodyClassName = "p-5 sm:p-6",
  headerClassName = "",
  interactive = false,
}) {
  let shellCls = "window-shell";
  let headerRadiusCls = "rounded-t-[19px]";
  if (variant === "glass") {
    shellCls = shape === "capsule" ? "window-capsule" : "window-glass";
    headerRadiusCls = "rounded-t-[21px]";
  } else if (shape === "capsule") {
    shellCls = "window-capsule";
    headerRadiusCls = "rounded-t-[21px]";
  }

  return (
    <section
      className={`${shellCls} ${clipContent ? "overflow-hidden" : "overflow-visible"} ${
        interactive ? "card-interactive" : ""
      } ${className}`}
    >
      {(title || badge || rightSlot) && (
        <header
          className={`window-titlebar flex flex-wrap items-center justify-between gap-2 px-5 py-3 ${headerRadiusCls} ${headerClassName}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-campus" aria-hidden="true" />
            {title && (
              <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {title}
              </span>
            )}
            {subtitle && (
              <span className="hidden truncate text-xs text-muted/75 sm:inline">
                &middot; {subtitle}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {badge}
            {rightSlot}
          </div>
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
