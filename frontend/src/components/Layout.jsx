import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BookmarkCheck,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  ExternalLink,
  Globe,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  PlusCircle,
  UserCircle2,
  X,
  Car,
  Ticket,
  LogIn,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, setColdStartListener } from "../lib/api";
import { getInitials } from "../lib/format";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { RoleSwitchDialog } from "./RoleSwitchDialog";
import { useI18n } from "../i18n/I18nContext";
import { ROLE_META, getAccountRole } from "../lib/roles";

/** Passenger | Driver segmented control. Active segment takes the role's own accent colour. */
function RoleToggle({ activeRole, onSwitch, className = "" }) {
  const { t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("Active role")}
      className={`rounded-full bg-[#111111] p-1 ring-1 ring-white/[0.07] ${className}`}
    >
      <div className="grid grid-cols-2 gap-1">
        {["passenger", "driver"].map((r) => {
          const on = activeRole === r;
          const Icon = r === "driver" ? Car : Ticket;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={on}
              onClick={() => onSwitch(r)}
              className={`inline-flex min-h-[32px] items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all ${
                on ? "" : "text-white/50 hover:text-white"
              }`}
              style={on ? { background: ROLE_META[r].accent, color: ROLE_META[r].ink } : undefined}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {r === "driver" ? t("Driver") : t("Passenger")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const WORKSPACE_PREFIXES = [
  "/explore",
  "/rides",
  "/publish",
  "/my-rides",
  "/my-bookings",
  "/profile",
];

export function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [roleView, setRoleView] = useState("passenger");
  const [backendWaking, setBackendWaking] = useState(false);

  const [switchTarget, setSwitchTarget] = useState(null);
  const { t } = useI18n();

  const accountRole = isAuthenticated ? getAccountRole(user) : null;
  const effectiveRole = accountRole || roleView;
  const roleMeta = ROLE_META[effectiveRole];

  const isWorkspaceRoute = WORKSPACE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  useEffect(() => {
    setColdStartListener((isSlow) => setBackendWaking(isSlow));
    api.health().catch(() => {});
    return () => setColdStartListener(null);
  }, []);

  useEffect(() => {
    if (accountRole) {
      setRoleView(accountRole);
      return;
    }
    if (location.pathname.startsWith("/my-rides") || location.pathname.startsWith("/publish")) {
      setRoleView("driver");
    } else if (
      location.pathname.startsWith("/my-bookings") ||
      location.pathname.startsWith("/explore")
    ) {
      setRoleView("passenger");
    }
  }, [accountRole, location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate("/");
  };

  const handleRoleSwitch = (nextRole) => {
    if (accountRole) {
      // Signed in: a real switch, confirmed and validated by the API.
      if (accountRole !== nextRole) setSwitchTarget(nextRole);
      return;
    }
    // Guest: just preview the matching entry point.
    setRoleView(nextRole);
    navigate(nextRole === "driver" ? "/publish" : "/explore");
  };

  const allSidebarItems = [
    {
      to: "/my-rides",
      label: t("Dashboard"),
      short: "Dashboard",
      Icon: LayoutGrid,
      roles: ["driver"],
    },
    {
      to: "/explore",
      label: t("Explore rides"),
      short: "Explore",
      Icon: Compass,
      roles: ["passenger", "driver"],
    },
    {
      to: "/my-bookings",
      label: t("My bookings"),
      short: "Bookings",
      Icon: BookmarkCheck,
      roles: ["passenger"],
    },
    {
      to: "/publish",
      label: t("Publish trip"),
      short: "Publish",
      Icon: PlusCircle,
      roles: ["driver"],
    },
    {
      to: "/profile",
      label: t("Profile & vehicle"),
      short: "Profile",
      Icon: UserCircle2,
      roles: ["passenger", "driver"],
    },
  ];

  const visibleItems = accountRole
    ? allSidebarItems.filter((item) => item.roles.includes(accountRole))
    : allSidebarItems;

  const orderedSidebarItems =
    effectiveRole === "driver"
      ? visibleItems
      : [
          ...visibleItems.filter((i) => i.to === "/explore" || i.to === "/my-bookings"),
          ...visibleItems.filter((i) => i.to !== "/explore" && i.to !== "/my-bookings"),
        ];

  const tabItems = isAuthenticated
    ? orderedSidebarItems
    : [
        { to: "/explore", short: "Explore", Icon: Compass },
        { to: "/login", short: "Sign in", Icon: LogIn },
        { to: "/register", short: "Join", Icon: UserPlus },
      ];

  const roleDialog = switchTarget ? (
    <RoleSwitchDialog target={switchTarget} onClose={() => setSwitchTarget(null)} />
  ) : null;

  const coldStartBanner = backendWaking && (
    <div
      role="status"
      className="border-b border-[#F8C2D6]/25 bg-[#130C10] px-4 py-2.5 text-center text-xs font-medium text-white sm:text-sm"
    >
      <span className="inline-flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-[#F8C2D6]" aria-hidden="true" />
        <span>
          {t("Waking up the CoVoitCampus API server (cold start usually takes a few seconds)...")}
        </span>
      </span>
    </div>
  );

  // ===========================================================================
  // WORKSPACE SHELL — Exact Screenshot 1 Fixed Left Sidebar + Black Canvas
  // ===========================================================================
  if (isWorkspaceRoute) {
    return (
      <div className="flex min-h-screen flex-col overflow-x-clip bg-black text-white lg:flex-row">
        <aside
          aria-label={t("Workspace sidebar")}
          className={`hidden shrink-0 flex-col border-r border-white/[0.06] bg-[#080809] transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
            sidebarCollapsed ? "w-[74px] px-2.5 py-5" : "w-[252px] px-4 py-5"
          }`}
        >
          <div className="flex items-center justify-between px-1.5">
            <Link to="/" className="min-w-0 py-0.5">
              <BrandMark compact={sidebarCollapsed} />
            </Link>
          </div>

          {!sidebarCollapsed && (
            <RoleToggle activeRole={effectiveRole} onSwitch={handleRoleSwitch} className="mt-5" />
          )}

          {/* Sidebar Nav List (Exact DiarCare #1A1A1A Borderless Active Pill) */}
          <div className="mt-6 flex-1 overflow-y-auto">
            {!sidebarCollapsed && (
              <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-white/30">
                {t("Navigation")}
              </p>
            )}
            <nav aria-label={t("Sidebar navigation")} className="space-y-1">
              {orderedSidebarItems.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={sidebarCollapsed ? label : undefined}
                  style={({ isActive }) =>
                    isActive ? { boxShadow: `inset 2px 0 0 ${roleMeta.accent}` } : undefined
                  }
                  className={({ isActive }) =>
                    `flex min-h-[38px] items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors ${
                      sidebarCollapsed ? "justify-center px-0" : ""
                    } ${
                      isActive
                        ? "bg-[#1A1A1A] text-white"
                        : "text-white/55 hover:bg-white/[0.04] hover:text-white"
                    }`
                  }
                >
                  <Icon className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom Utility Section matching DiarCare 6e2e7da4.png */}
          <div className="mt-auto space-y-2 border-t border-white/[0.06] pt-4">
            <div className="space-y-0.5">
              <Link
                to="/"
                title={sidebarCollapsed ? t("View site") : undefined}
                className={`flex min-h-[34px] items-center gap-3 rounded-xl px-3 text-[12.5px] font-medium text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white ${
                  sidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span>{t("View site")}</span>}
              </Link>
              <a
                href={`${api.baseUrl}/docs`}
                target="_blank"
                rel="noreferrer"
                title={sidebarCollapsed ? t("API Docs") : undefined}
                className={`flex min-h-[34px] items-center gap-3 rounded-xl px-3 text-[12.5px] font-medium text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white ${
                  sidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span>{t("API Docs")}</span>}
              </a>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  title={sidebarCollapsed ? t("Sign out") : undefined}
                  className={`flex min-h-[34px] w-full items-center gap-3 rounded-xl px-3 text-left text-[12.5px] font-medium text-white/55 transition-colors hover:bg-red-400/10 hover:text-red-200 ${
                    sidebarCollapsed ? "justify-center px-0" : ""
                  }`}
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span>{t("Sign out")}</span>}
                </button>
              )}
            </div>

            {!sidebarCollapsed && (
              <div className="rounded-2xl bg-[#111111] p-2.5 ring-1 ring-white/[0.06]">
                {isAuthenticated ? (
                  <Link to="/profile" className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1D1D1D] font-mono text-[11px] font-semibold text-[#F8C2D6]">
                      {getInitials(user?.display_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-white">
                        {user?.display_name}
                      </p>
                      <p className="truncate text-[10.5px] text-white/40">{user?.email}</p>
                      <span
                        className="mt-1 inline-flex items-center rounded-full px-1.5 py-px font-mono text-[9px] font-semibold uppercase tracking-wider"
                        style={{ background: roleMeta.accentSoft, color: roleMeta.accent }}
                      >
                        {effectiveRole === "driver" ? t("Driver") : t("Passenger")}
                      </span>
                    </div>
                  </Link>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-white/50">{t("Guest session")}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Link
                        to="/login"
                        className="inline-flex min-h-[32px] items-center justify-center rounded-full bg-black text-xs font-medium text-white ring-1 ring-white/15 hover:ring-[#F8C2D6]/50"
                      >
                        {t("Sign in")}
                      </Link>
                      <Link
                        to="/register"
                        className="inline-flex min-h-[32px] items-center justify-center rounded-full bg-[#F8C2D6] text-xs font-semibold text-black hover:bg-[#FCE0EB]"
                      >
                        {t("Join")}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!sidebarCollapsed && <LanguageSwitcher className="mx-1" />}

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? t("Expand sidebar") : t("Collapse menu")}
              title={sidebarCollapsed ? t("Expand sidebar") : t("Collapse menu")}
              className={`flex min-h-[32px] w-full items-center gap-2 rounded-xl px-3 text-xs font-medium text-white/40 transition-colors hover:text-white ${
                sidebarCollapsed ? "justify-center px-0" : ""
              }`}
            >
              {sidebarCollapsed ? (
                <ChevronsRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <>
                  <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t("Collapse menu")}</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Right Column + Mobile Workspace Header */}
        <div className="flex min-w-0 flex-1 flex-col bg-black">
          {coldStartBanner}

          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.08] bg-black/95 px-4 backdrop-blur-xl lg:hidden">
            <Link to="/" className="min-w-0">
              <BrandMark />
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label={t("Open workspace menu")}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#0B0B0D] text-white"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </header>

          {mobileMenuOpen && (
            <div className="border-b border-white/[0.08] bg-[#0B0B0D] px-4 py-4 lg:hidden">
              <RoleToggle activeRole={effectiveRole} onSwitch={handleRoleSwitch} className="mb-3" />
              <nav aria-label={t("Mobile workspace navigation")} className="space-y-1">
                {orderedSidebarItems.map(({ to, label, Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium ${
                        isActive
                          ? "border border-white/[0.08] bg-[#161619] text-white"
                          : "text-[#8A8A93] hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}
                <Link
                  to="/"
                  className="flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-[#8A8A93] hover:text-white"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>{t("View site")}</span>
                </Link>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[42px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-sm font-medium text-[#FB7185] hover:bg-[#2C1017]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t("Sign out")}</span>
                  </button>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-2 pt-2">
                    <Link
                      to="/login"
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-white/[0.12] bg-black text-sm font-medium text-white"
                    >
                      {t("Sign in")}
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#F8C2D6] text-sm font-semibold text-black"
                    >
                      {t("Join")}
                    </Link>
                  </div>
                )}
              </nav>
            </div>
          )}

          <main className="min-w-0 flex-1 overflow-x-clip bg-black pb-[76px] lg:pb-0">
            {children}
          </main>

          <nav
            aria-label={t("Workspace tabs")}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-black/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
          >
            <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
              {tabItems.map(({ to, short, Icon }) => (
                <li key={to} className="min-w-0 flex-1">
                  <NavLink
                    to={to}
                    style={({ isActive }) => (isActive ? { color: roleMeta.accent } : undefined)}
                    className={({ isActive }) =>
                      `flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors ${
                        isActive ? "" : "text-white/45 active:text-white"
                      }`
                    }
                  >
                    <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                    <span className="max-w-full truncate px-1">{t(short)}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {roleDialog}
      </div>
    );
  }

  // ===========================================================================
  // LANDING & AUTH HEADER — Exact Screenshot 2 / 4 / 5 Pill Capsules
  // ===========================================================================
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-black text-white">
      {coldStartBanner}

      <header className="sticky top-0 z-40 overflow-x-clip border-b border-white/[0.06] bg-black/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center">
            <Link to="/" className="min-w-0 py-1" onClick={() => setMobileMenuOpen(false)}>
              <BrandMark />
            </Link>
          </div>

          <nav
            aria-label={t("Primary navigation")}
            className="hidden items-center gap-1 rounded-full border border-white/[0.12] bg-[#08080A]/90 px-2 py-1 backdrop-blur-md lg:flex"
          >
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                `inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive ? "bg-white/[0.09] text-white" : "text-[#9A9AA4] hover:text-white"
                }`
              }
            >
              {t("Explore")}
            </NavLink>
            <a
              href="/#algeria-map"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#9A9AA4] transition-colors hover:text-white"
            >
              {t("Corridors")}
            </a>
            <a
              href="/#steps"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#9A9AA4] transition-colors hover:text-white"
            >
              {t("How it works")}
            </a>
            <a
              href="/#live-rides"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#9A9AA4] transition-colors hover:text-white"
            >
              {t("Departures")}
            </a>
          </nav>

          {/* Right Pill CTAs (Light-Pink Filled + Black Outlined matching Screenshots 2-5) */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <LanguageSwitcher />
            {isAuthenticated ? (
              <>
                <Link
                  to={accountRole === "driver" ? "/my-rides" : "/my-bookings"}
                  className="btn-press inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full bg-[#F8C2D6] px-4 text-xs font-semibold text-black hover:bg-[#FCE0EB]"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{accountRole === "driver" ? t("Dashboard") : t("My bookings")}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.15] bg-black px-4 text-xs font-medium text-white hover:border-[#F8C2D6]/50"
                >
                  {t("Sign out")}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/explore"
                  className="btn-press inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full bg-[#F8C2D6] px-4 text-xs font-semibold text-black hover:bg-[#FCE0EB]"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("Find a ride")}</span>
                </Link>
                <Link
                  to="/login"
                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.15] bg-black px-4 text-xs font-medium text-white hover:border-[#F8C2D6]/50"
                >
                  <span>{t("Sign in")}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t("Close menu") : t("Open menu")}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-[#0B0B0D] text-white"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-white/[0.08] bg-[#0B0B0D] px-4 py-3 lg:hidden">
            <nav aria-label={t("Mobile navigation")} className="flex flex-col gap-1">
              <NavLink
                to="/explore"
                className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
              >
                {t("Explore rides")}
              </NavLink>
              {(!isAuthenticated || accountRole === "driver") && (
                <NavLink
                  to="/publish"
                  className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
                >
                  {t("Publish a ride")}
                </NavLink>
              )}
              {isAuthenticated ? (
                <>
                  {accountRole === "driver" ? (
                    <NavLink
                      to="/my-rides"
                      className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
                    >
                      {t("Dashboard")}
                    </NavLink>
                  ) : (
                    <NavLink
                      to="/my-bookings"
                      className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
                    >
                      {t("My bookings")}
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[42px] items-center rounded-[10px] px-3 text-left text-sm font-medium text-[#FB7185] hover:bg-[#2C1017]"
                  >
                    {t("Sign out")}
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-white/[0.14] bg-black text-sm font-medium text-white"
                  >
                    {t("Sign in")}
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#F8C2D6] text-sm font-semibold text-black"
                  >
                    {t("Join")}
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="min-w-0 flex-1 overflow-x-clip bg-black">{children}</main>
      {roleDialog}

      <footer className="border-t border-white/[0.06] bg-black py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-xs text-[#7C7C85] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1.5">
            <BrandMark />
            <p>
              {t(
                "University inter-municipality student carpooling along Algeria's Autoroute Est-Ouest."
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium text-[#F8C2D6]">
            <Link to="/explore" className="hover:underline">
              {t("Explore")}
            </Link>
            {!isAuthenticated || accountRole === "driver" ? (
              <>
                <Link to="/publish" className="hover:underline">
                  {t("Publish")}
                </Link>
                <Link to="/my-rides" className="hover:underline">
                  {t("Dashboard")}
                </Link>
              </>
            ) : (
              <Link to="/my-bookings" className="hover:underline">
                {t("My bookings")}
              </Link>
            )}
            <a
              href={`${api.baseUrl}/docs`}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              {t("API Docs")}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
