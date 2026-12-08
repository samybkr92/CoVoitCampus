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
  Moon,
  PlusCircle,
  UserCircle2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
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
      return "20:00";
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
  const navigate = useNavigate();
  const location = useLocation();
  const algiersTime = useAlgiersTime();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [roleView, setRoleView] = useState("passenger");
  const [backendWaking, setBackendWaking] = useState(false);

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
    { to: "/my-rides", label: "Dashboard", Icon: LayoutGrid, group: "driver" },
    { to: "/explore", label: "Explore rides", Icon: Compass, group: "passenger" },
    { to: "/my-bookings", label: "My bookings", Icon: BookmarkCheck, group: "passenger" },
    { to: "/publish", label: "Publish trip", Icon: PlusCircle, group: "driver" },
    { to: "/profile", label: "Profile & vehicle", Icon: UserCircle2, group: "all" },
  ];

  const orderedSidebarItems =
    roleView === "driver"
      ? sidebarItems
      : [sidebarItems[1], sidebarItems[2], sidebarItems[0], sidebarItems[3], sidebarItems[4]];

  const coldStartBanner = backendWaking && (
    <div
      role="status"
      className="border-b border-[#F8C2D6]/25 bg-[#130C10] px-4 py-2.5 text-center text-xs font-medium text-white sm:text-sm"
    >
      <span className="inline-flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-[#F8C2D6]" aria-hidden="true" />
        <span>
          Waking up the CoVoitCampus API server (cold start usually takes a few seconds)...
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
          aria-label="Workspace sidebar"
          className={`hidden shrink-0 flex-col border-r border-white/[0.08] bg-black transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
            sidebarCollapsed ? "w-[74px] px-2.5 py-5" : "w-[250px] px-4 py-5"
          }`}
        >
          <div className="flex items-center justify-between px-1.5">
            <Link to="/" className="min-w-0 py-0.5">
              <BrandMark compact={sidebarCollapsed} />
            </Link>
          </div>

          {/* Exact Segmented Mode Toggle (Passenger | Driver) matching Client | Admin */}
          {!sidebarCollapsed && (
            <div className="mt-5 rounded-full border border-white/[0.08] bg-[#0B0B0D] p-1">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch("passenger")}
                  className={`min-h-[32px] rounded-full text-xs font-semibold transition-all ${
                    roleView === "passenger"
                      ? "bg-[#F8C2D6] text-black shadow-sm"
                      : "text-[#8A8A93] hover:text-white"
                  }`}
                >
                  Passenger
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch("driver")}
                  className={`min-h-[32px] rounded-full text-xs font-semibold transition-all ${
                    roleView === "driver"
                      ? "bg-[#F8C2D6] text-black shadow-sm"
                      : "text-[#8A8A93] hover:text-white"
                  }`}
                >
                  Driver
                </button>
              </div>
            </div>
          )}

          {/* Sidebar Nav List */}
          <div className="mt-6 flex-1 overflow-y-auto">
            {!sidebarCollapsed && (
              <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#585860]">
                Navigation
              </p>
            )}
            <nav aria-label="Sidebar navigation" className="space-y-1">
              {orderedSidebarItems.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={sidebarCollapsed ? label : undefined}
                  className={({ isActive }) =>
                    `flex min-h-[39px] items-center gap-3 rounded-[10px] px-3 text-[13px] font-medium transition-colors ${
                      sidebarCollapsed ? "justify-center px-0" : ""
                    } ${
                      isActive
                        ? "border border-white/[0.08] bg-[#161619] text-white"
                        : "border border-transparent text-[#85858E] hover:bg-white/[0.03] hover:text-white"
                    }`
                  }
                >
                  <Icon className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom Utility Section matching Screenshot 1 */}
          <div className="mt-auto space-y-2 border-t border-white/[0.06] pt-4">
            <div className="space-y-0.5">
              <Link
                to="/"
                title={sidebarCollapsed ? "View site" : undefined}
                className={`flex min-h-[36px] items-center gap-3 rounded-[10px] px-3 text-[12.5px] font-medium text-[#85858E] transition-colors hover:bg-white/[0.03] hover:text-white ${
                  sidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span>View site</span>}
              </Link>
              <a
                href={`${api.baseUrl}/docs`}
                target="_blank"
                rel="noreferrer"
                title={sidebarCollapsed ? "API Docs" : undefined}
                className={`flex min-h-[36px] items-center gap-3 rounded-[10px] px-3 text-[12.5px] font-medium text-[#85858E] transition-colors hover:bg-white/[0.03] hover:text-white ${
                  sidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span>API Docs</span>}
              </a>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  title={sidebarCollapsed ? "Sign out" : undefined}
                  className={`flex min-h-[36px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[12.5px] font-medium text-[#85858E] transition-colors hover:bg-[#2C1017] hover:text-[#FB7185] ${
                    sidebarCollapsed ? "justify-center px-0" : ""
                  }`}
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && <span>Sign out</span>}
                </button>
              )}
            </div>

            {!sidebarCollapsed && (
              <div className="rounded-[12px] border border-white/[0.07] bg-[#101013] p-2.5">
                {isAuthenticated ? (
                  <Link to="/profile" className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#19191E] font-mono text-[11px] font-semibold text-[#F8C2D6]">
                      {getInitials(user?.display_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-white">
                        {user?.display_name}
                      </p>
                      <p className="truncate text-[10.5px] text-[#73737C]">{user?.email}</p>
                    </div>
                  </Link>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#85858E]">Guest session</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Link
                        to="/login"
                        className="inline-flex min-h-[32px] items-center justify-center rounded-full border border-white/[0.12] bg-black text-xs font-medium text-white hover:border-[#F8C2D6]/50"
                      >
                        Sign in
                      </Link>
                      <Link
                        to="/register"
                        className="inline-flex min-h-[32px] items-center justify-center rounded-full bg-[#F8C2D6] text-xs font-semibold text-black hover:bg-[#FCE0EB]"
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
              className={`flex min-h-[32px] w-full items-center gap-2 rounded-[10px] px-3 text-xs font-medium text-[#73737C] transition-colors hover:text-white ${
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

        {/* Right Column + Mobile Workspace Header */}
        <div className="flex min-w-0 flex-1 flex-col bg-black">
          {coldStartBanner}

          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.08] bg-black/95 px-4 backdrop-blur-xl lg:hidden">
            <Link to="/" className="min-w-0">
              <BrandMark />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Open workspace menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#0B0B0D] text-white"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </header>

          {mobileMenuOpen && (
            <div className="border-b border-white/[0.08] bg-[#0B0B0D] px-4 py-4 lg:hidden">
              <nav aria-label="Mobile workspace navigation" className="space-y-1">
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
                  <span>View site</span>
                </Link>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[42px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-sm font-medium text-[#FB7185] hover:bg-[#2C1017]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-2 pt-2">
                    <Link
                      to="/login"
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-white/[0.12] bg-black text-sm font-medium text-white"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#F8C2D6] text-sm font-semibold text-black"
                    >
                      Join
                    </Link>
                  </div>
                )}
              </nav>
            </div>
          )}

          <main className="min-w-0 flex-1 overflow-x-clip bg-black">{children}</main>
        </div>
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
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link to="/" className="min-w-0 py-1" onClick={() => setMobileMenuOpen(false)}>
              <BrandMark />
            </Link>

            <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0B0B0D] px-3 py-1 font-mono text-[11px] text-[#9A9AA4] sm:inline-flex">
              <Moon className="h-3 w-3 text-[#F8C2D6]" aria-hidden="true" />
              <span>Alger &middot; {algiersTime}</span>
            </span>
          </div>

          <nav
            aria-label="Primary navigation"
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
              Explore
            </NavLink>
            <a
              href="/#algeria-map"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#9A9AA4] transition-colors hover:text-white"
            >
              Corridors
            </a>
            <a
              href="/#steps"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#9A9AA4] transition-colors hover:text-white"
            >
              How it works
            </a>
            <a
              href="/#live-rides"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#9A9AA4] transition-colors hover:text-white"
            >
              Departures
            </a>
          </nav>

          {/* Right Pill CTAs (Light-Pink Filled + Black Outlined matching Screenshots 2-5) */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {isAuthenticated ? (
              <>
                <Link
                  to="/my-rides"
                  className="btn-press inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full bg-[#F8C2D6] px-4 text-xs font-semibold text-black hover:bg-[#FCE0EB]"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.15] bg-black px-4 text-xs font-medium text-white hover:border-[#F8C2D6]/50"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/explore"
                  className="btn-press inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full bg-[#F8C2D6] px-4 text-xs font-semibold text-black hover:bg-[#FCE0EB]"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Find a ride</span>
                </Link>
                <Link
                  to="/login"
                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.15] bg-black px-4 text-xs font-medium text-white hover:border-[#F8C2D6]/50"
                >
                  <span>Sign in</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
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
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <NavLink
                to="/explore"
                className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
              >
                Explore rides
              </NavLink>
              <NavLink
                to="/publish"
                className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
              >
                Publish a ride
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/my-rides"
                    className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
                  >
                    Dashboard
                  </NavLink>
                  <NavLink
                    to="/my-bookings"
                    className="flex min-h-[42px] items-center rounded-[10px] px-3 text-sm font-medium text-white hover:bg-white/[0.04]"
                  >
                    My bookings
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[42px] items-center rounded-[10px] px-3 text-left text-sm font-medium text-[#FB7185] hover:bg-[#2C1017]"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-white/[0.14] bg-black text-sm font-medium text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#F8C2D6] text-sm font-semibold text-black"
                  >
                    Join
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="min-w-0 flex-1 overflow-x-clip bg-black">{children}</main>

      <footer className="border-t border-white/[0.06] bg-black py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-xs text-[#7C7C85] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1.5">
            <BrandMark />
            <p>
              University inter-municipality student carpooling along Algeria&apos;s Autoroute
              Est-Ouest.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium text-[#F8C2D6]">
            <Link to="/explore" className="hover:underline">
              Explore
            </Link>
            <Link to="/publish" className="hover:underline">
              Publish
            </Link>
            <Link to="/my-rides" className="hover:underline">
              Dashboard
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
