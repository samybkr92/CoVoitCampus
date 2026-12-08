import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BookmarkCheck,
  Car,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  ExternalLink,
  Globe,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Sun,
  UserCircle2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { api, setColdStartListener } from "../lib/api";
import { getInitials } from "../lib/format";
import { BrandMark } from "./BrandMark";

const WORKSPACE_PREFIXES = [
  "/explore",
  "/rides",
  "/publish",
  "/my-rides",
  "/my-bookings",
  "/profile",
];

function useAlgiersTime() {
  const [label, setLabel] = useState(() => {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Algiers",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
    } catch {
      return "17:00";
    }
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      try {
        setLabel(
          new Intl.DateTimeFormat("en-GB", {
            timeZone: "Africa/Algiers",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(new Date())
        );
      } catch {
        // Ignore clock formatting failures
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  return label;
}

export function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, setTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const algiersTime = useAlgiersTime();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [roleView, setRoleView] = useState("passenger");
  const [backendWaking, setBackendWaking] = useState(false);
  const [pageScrollRatio, setPageScrollRatio] = useState(0);

  const isWorkspaceRoute = WORKSPACE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  useEffect(() => {
    setColdStartListener((isSlow) => setBackendWaking(isSlow));
    api.health().catch(() => {});
    return () => setColdStartListener(null);
  }, []);

  useEffect(() => {
    if (location.pathname.startsWith("/my-rides") || location.pathname.startsWith("/publish")) {
      setRoleView("driver");
    } else if (
      location.pathname.startsWith("/my-bookings") ||
      location.pathname.startsWith("/explore")
    ) {
      setRoleView("passenger");
    }
  }, [location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return undefined;

    let raf = 0;
    const updateScroll = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      setPageScrollRatio(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate("/");
  };

  const handleRoleSwitch = (nextRole) => {
    setRoleView(nextRole);
    if (nextRole === "driver") {
      navigate(isAuthenticated ? "/my-rides" : "/publish");
    } else {
      navigate("/explore");
    }
  };

  const sidebarItems = [
    { to: "/explore", label: "Explore rides", Icon: Compass, group: "passenger" },
    { to: "/my-bookings", label: "My bookings", Icon: BookmarkCheck, group: "passenger" },
    { to: "/publish", label: "Publish a ride", Icon: PlusCircle, group: "driver" },
    { to: "/my-rides", label: "My rides", Icon: Car, group: "driver" },
    { to: "/profile", label: "Profile", Icon: UserCircle2, group: "all" },
  ];

  const orderedSidebarItems =
    roleView === "driver"
      ? [sidebarItems[3], sidebarItems[2], sidebarItems[0], sidebarItems[1], sidebarItems[4]]
      : sidebarItems;

  const coldStartBanner = backendWaking && (
    <div
      role="status"
      className="border-b border-amberbrand/30 bg-amberbrand-soft px-4 py-2.5 text-center text-xs font-medium text-charcoal sm:text-sm"
    >
      <span className="inline-flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-amberbrand" aria-hidden="true" />
        <span>
          Waking up the CoVoitCampus API server (cold start usually takes a few seconds)...
        </span>
      </span>
    </div>
  );

  // ===========================================================================
  // MODE B: WORKSPACE SIDEBAR LAYOUT (DiarCare Dashboard Sidebar Inspiration)
  // ===========================================================================
  if (isWorkspaceRoute) {
    return (
      <div className="flex min-h-screen flex-col overflow-x-clip bg-ivory text-charcoal lg:flex-row">
        {/* Desktop Collapsible Fixed Left Sidebar */}
        <aside
          aria-label="Workspace sidebar"
          className={`hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
            sidebarCollapsed ? "w-[78px] px-2.5 py-5" : "w-[254px] px-4 py-5"
          }`}
        >
          <div className="flex items-center justify-between px-1">
            <Link to="/" className="min-w-0 rounded-control py-1">
              <BrandMark compact={sidebarCollapsed} />
            </Link>
          </div>

          {/* Role Switcher Segmented Control (Passenger | Driver) */}
          {!sidebarCollapsed && (
            <div className="mt-5 rounded-full border border-border bg-elevated p-1">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch("passenger")}
                  className={`min-h-[34px] rounded-full text-xs font-semibold transition-all ${
                    roleView === "passenger"
                      ? "bg-forest text-onforest shadow-sm"
                      : "text-muted hover:text-charcoal"
                  }`}
                >
                  Passenger
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch("driver")}
                  className={`min-h-[34px] rounded-full text-xs font-semibold transition-all ${
                    roleView === "driver"
                      ? "bg-forest text-onforest shadow-sm"
                      : "text-muted hover:text-charcoal"
                  }`}
                >
                  Driver
                </button>
              </div>
            </div>
          )}

          {/* Primary Workspace Links */}
          <div className="mt-6 flex-1 overflow-y-auto">
            {!sidebarCollapsed && (
              <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                Workspace
              </p>
            )}
            <nav aria-label="Sidebar navigation" className="space-y-1">
              {orderedSidebarItems.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={sidebarCollapsed ? label : undefined}
                  className={({ isActive }) =>
                    `flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all ${
                      sidebarCollapsed ? "justify-center px-0" : ""
                    } ${
                      isActive
                        ? "border border-border bg-elevated text-campus shadow-sm"
                        : "border border-transparent text-muted hover:bg-elevated/60 hover:text-charcoal"
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom Utility Controls */}
          <div className="mt-auto space-y-2.5 border-t border-border pt-4">
            {!sidebarCollapsed ? (
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="font-mono text-[11px] text-muted">Theme</span>
                <div className="grid grid-cols-2 rounded-full border border-border bg-elevated p-0.5">
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      isDark ? "bg-forest text-onforest" : "text-muted hover:text-charcoal"
                    }`}
                  >
                    Black
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      !isDark ? "bg-forest text-onforest" : "text-muted hover:text-charcoal"
                    }`}
                  >
                    Light
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                title={isDark ? "Switch to light mode" : "Switch to black mode"}
                className="flex h-10 w-full items-center justify-center rounded-xl border border-border bg-elevated text-charcoal hover:border-campus/40"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-campus" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-campus" aria-hidden="true" />
                )}
              </button>
            )}

            <div className="space-y-1">
              <Link
                to="/"
                title={sidebarCollapsed ? "View landing site" : undefined}
                className={`flex min-h-[38px] items-center gap-3 rounded-xl px-3 text-xs font-medium text-muted hover:bg-elevated/60 hover:text-charcoal ${
                  sidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span>View home site</span>}
              </Link>
              <a
                href={`${api.baseUrl}/docs`}
                target="_blank"
                rel="noreferrer"
                title={sidebarCollapsed ? "API Docs" : undefined}
                className={`flex min-h-[38px] items-center gap-3 rounded-xl px-3 text-xs font-medium text-muted hover:bg-elevated/60 hover:text-charcoal ${
                  sidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span>API Docs (/docs)</span>}
              </a>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  title={sidebarCollapsed ? "Sign out" : undefined}
                  className={`flex min-h-[38px] w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-medium text-muted hover:bg-danger-soft hover:text-danger ${
                    sidebarCollapsed ? "justify-center px-0" : ""
                  }`}
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span>Sign out</span>}
                </button>
              )}
            </div>

            {/* User Card */}
            {!sidebarCollapsed && (
              <div className="rounded-2xl border border-border bg-elevated/60 p-3">
                {isAuthenticated ? (
                  <Link to="/profile" className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-sage font-mono text-xs font-bold text-campus">
                      {getInitials(user?.display_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-charcoal">
                        {user?.display_name}
                      </p>
                      <p className="truncate text-[11px] text-muted">{user?.email}</p>
                    </div>
                  </Link>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted">Not signed in</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Link
                        to="/login"
                        className="inline-flex min-h-[34px] items-center justify-center rounded-full border border-border bg-surface text-xs font-semibold text-charcoal hover:bg-elevated"
                      >
                        Sign in
                      </Link>
                      <Link
                        to="/register"
                        className="inline-flex min-h-[34px] items-center justify-center rounded-full bg-forest text-xs font-semibold text-onforest hover:bg-forest-hover"
                      >
                        Join
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse menu"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse menu"}
              className={`flex min-h-[34px] w-full items-center gap-2 rounded-xl px-3 text-xs font-medium text-muted hover:text-charcoal ${
                sidebarCollapsed ? "justify-center px-0" : ""
              }`}
            >
              {sidebarCollapsed ? (
                <ChevronsRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <>
                  <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Collapse menu</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Right Content Column + Mobile Top Bar */}
        <div className="flex min-w-0 flex-1 flex-col">
          {coldStartBanner}

          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-ivory/90 px-4 backdrop-blur-xl lg:hidden">
            <Link to="/" className="min-w-0">
              <BrandMark />
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to black mode"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-charcoal"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-campus" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-campus" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label="Open workspace menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-charcoal"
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
            <div className="border-b border-border bg-surface px-4 py-4 lg:hidden">
              <nav aria-label="Mobile workspace navigation" className="space-y-1.5">
                {orderedSidebarItems.map(({ to, label, Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium ${
                        isActive ? "bg-elevated text-campus" : "text-charcoal hover:bg-elevated/60"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}
                <Link
                  to="/"
                  className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted hover:bg-elevated/60"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>View home site</span>
                </Link>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-danger hover:bg-danger-soft"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-2 pt-2">
                    <Link
                      to="/login"
                      className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-border bg-elevated text-sm font-medium text-charcoal"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-forest text-sm font-semibold text-onforest"
                    >
                      Create account
                    </Link>
                  </div>
                )}
              </nav>
            </div>
          )}

          <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // MODE A: LANDING & AUTH FLOATING TOP BAR (DiarCare Hero Header Inspiration)
  // ===========================================================================
  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
      isActive ? "bg-elevated text-campus" : "text-muted hover:text-charcoal"
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ivory text-charcoal">
      {coldStartBanner}

      <header className="sticky top-0 z-40 overflow-x-clip border-b border-border/60 bg-ivory/75 backdrop-blur-xl">
        <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-forest via-campus to-transparent transition-[width] duration-75"
            style={{ width: `${Math.round(pageScrollRatio * 100)}%` }}
          />
        </div>

        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              to="/"
              className="min-w-0 rounded-control py-1"
              onClick={() => setMobileMenuOpen(false)}
            >
              <BrandMark />
            </Link>

            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface/85 px-3 py-1 font-mono text-[11px] text-muted sm:inline-flex">
              <Sun className="h-3 w-3 text-campus" aria-hidden="true" />
              <span>Alger &middot; {algiersTime}</span>
            </span>
          </div>

          {/* Center Floating Pill Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full border border-border bg-surface/80 p-1 backdrop-blur-md lg:flex"
          >
            <NavLink to="/explore" className={navLinkClass}>
              Explore
            </NavLink>
            <a
              href="/#steps"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-muted transition-all hover:text-charcoal"
            >
              How it works
            </a>
            <a
              href="/#live-rides"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-muted transition-all hover:text-charcoal"
            >
              Departures
            </a>
            <a
              href={`${api.baseUrl}/docs`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-muted transition-all hover:text-charcoal"
            >
              API Docs
            </a>
          </nav>

          {/* Right Pill CTAs */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to black mode"}
              title={isDark ? "Switch to light mode" : "Switch to black mode"}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/85 text-charcoal hover:border-campus/50"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-campus" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-campus" aria-hidden="true" />
              )}
            </button>

            {isAuthenticated ? (
              <>
                <Link
                  to="/my-rides"
                  className="btn-press inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full bg-forest px-4 text-xs font-semibold text-onforest hover:bg-forest-hover"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Workspace</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-press inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface/85 px-4 text-xs font-medium text-charcoal hover:bg-elevated"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/explore"
                  className="btn-press inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full bg-forest px-4 text-xs font-semibold text-onforest hover:bg-forest-hover"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Find a ride</span>
                </Link>
                <Link
                  to="/login"
                  className="btn-press inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface/85 px-4 text-xs font-medium text-charcoal hover:border-campus/40 hover:bg-elevated"
                >
                  <span>Sign in</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to black mode"}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-charcoal"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-campus" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-campus" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-charcoal"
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
          <div className="border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-lg lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <NavLink
                to="/explore"
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-charcoal hover:bg-elevated"
              >
                Explore rides
              </NavLink>
              <NavLink
                to="/publish"
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-charcoal hover:bg-elevated"
              >
                Publish a ride
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/my-rides"
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-charcoal hover:bg-elevated"
                  >
                    My rides
                  </NavLink>
                  <NavLink
                    to="/my-bookings"
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-charcoal hover:bg-elevated"
                  >
                    My bookings
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-left text-sm font-medium text-danger hover:bg-danger-soft"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-border bg-elevated text-sm font-medium text-charcoal"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-forest text-sm font-semibold text-onforest"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>

      <footer className="border-t border-border bg-surface/60 py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <p className="font-display text-sm font-bold tracking-wide text-charcoal">
              COVOIT<span className="text-campus">CAMPUS</span>
            </p>
            <p>
              University inter-municipality student carpooling · Sample listings in demo mode are
              fictional.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-medium text-campus">
            <Link to="/explore" className="hover:underline">
              Explore
            </Link>
            <Link to="/publish" className="hover:underline">
              Publish
            </Link>
            <a
              href={`${api.baseUrl}/docs`}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
