export default function WindowFrame({
  title,
  subtitle,
  badge,
  rightSlot,
  children,
  variant = "solid",
  shape = "asymmetric",
  clipContent = false,
  className = "",
  bodyClassName = "p-5 sm:p-6",
  headerClassName = "",
  interactive = false,
}) {
  let shellCls = "window-shell";
  let headerRadiusCls = "rounded-tl-[25px] rounded-tr-[5px]";
  if (variant === "glass") {
    shellCls = shape === "capsule" ? "window-capsule" : "window-glass";
    headerRadiusCls =
      shape === "capsule" ? "rounded-t-[21px]" : "rounded-tl-[27px] rounded-tr-[7px]";
  } else if (shape === "capsule") {
    shellCls = "rounded-[22px] border border-border bg-surface shadow-window";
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
          className={`window-titlebar flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 ${headerRadiusCls} ${headerClassName}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-block h-2 w-2 rotate-45 bg-campus" aria-hidden="true" />
            {title && (
              <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                {title}
              </span>
            )}
            {subtitle && (
              <span className="hidden truncate text-xs text-muted/75 sm:inline">
                &mdash; {subtitle}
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
