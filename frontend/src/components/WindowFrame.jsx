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
  if (variant === "glass") {
    shellCls = shape === "capsule" ? "window-capsule" : "window-glass";
  } else if (shape === "capsule") {
    shellCls = "window-capsule";
  }

  const hasHeader = Boolean(title || badge || rightSlot);

  return (
    <section
      className={`${shellCls} ${clipContent ? "overflow-hidden" : "overflow-visible"} ${
        interactive ? "card-interactive" : ""
      } ${className}`}
    >
      <div className={bodyClassName}>
        {hasHeader && (
          <header
            className={`mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5 ${headerClassName}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              {title && (
                <span className="truncate font-heading text-sm font-semibold tracking-tight text-white">
                  {title}
                </span>
              )}
              {subtitle && (
                <span className="hidden truncate text-xs text-muted sm:inline">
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
        {children}
      </div>
    </section>
  );
}
