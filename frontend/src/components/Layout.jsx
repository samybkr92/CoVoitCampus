import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BookmarkCheck,
  Car,
  Compass,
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
import { BrandMark } from "./BrandMark";

export function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backendWaking, setBackendWaking] = useState(false);
  const [pageScrollRatio, setPageScrollRatio] = useState(0);

  useEffect(() => {
    setColdStartListener((isSlow) => setBackendWaking(isSlow));
    api.health().catch(() => {});
    return () => setColdStartListener(null);
  }, []);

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

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
      isActive
        ? "bg-sage text-forest shadow-sm dark:text-campus font-semibold"
        : "text-charcoal/80 hover:bg-surface hover:text-charcoal"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `flex min-h-[44px] items-center gap-2.5 rounded-control px-3 py-2.5 text-sm font-medium ${
      isActive
        ? "bg-sage text-forest dark:text-campus font-semibold"
        : "text-charcoal hover:bg-elevated"
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ivory text-charcoal">
      {backendWaking && (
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
      )}

      <header className="sticky top-0 z-40 overflow-x-clip border-b border-border/75 bg-surface/80 backdrop-blur-xl">
        {/* Global scroll progress hairline */}
        <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-forest via-campus to-amberbrand transition-[width] duration-75"
            style={{ width: `${Math.round(pageScrollRatio * 100)}%` }}
          />
        </div>

        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 xl:gap-5">
            <Link
              to="/"
              className="min-w-0 rounded-control py-1"
              onClick={() => setMobileMenuOpen(false)}
            >
              <BrandMark />
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 rounded-full border border-border/80 bg-elevated/60 p-1 lg:flex"
            >
              {isAuthenticated ? (
                <>
                  <NavLink to="/explore" className={navLinkClass}>
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    Explore
                  </NavLink>
                  <NavLink to="/publish" className={navLinkClass}>
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    Publish a ride
                  </NavLink>
                  <NavLink to="/my-rides" className={navLinkClass}>
                    <Car className="h-4 w-4" aria-hidden="true" />
                    My rides
                  </NavLink>
                  <NavLink to="/my-bookings" className={navLinkClass}>
                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    My bookings
                  </NavLink>
                  <NavLink to="/profile" className={navLinkClass}>
                    <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                    Profile
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/explore" className={navLinkClass}>
                    Find a Ride
                  </NavLink>
                  <a
                    href="/#journey"
                    className="inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-charcoal/80 transition-all hover:bg-surface hover:text-charcoal"
                  >
                    The Journey
                  </a>
                  <a
                    href="/#live-rides"
                    className="inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-charcoal/80 transition-all hover:bg-surface hover:text-charcoal"
                  >
                    Active Departures
                  </a>
                </>
              )}
            </nav>
          </div>

          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-elevated/75 text-charcoal hover:border-campus/50 hover:bg-elevated"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amberbrand" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-forest" aria-hidden="true" />
              )}
            </button>

            {isAuthenticated ? (
              <>
                <span className="hidden text-xs text-muted xl:inline">
                  Signed in as <strong className="text-charcoal">{user?.display_name}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-press inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn-press inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="btn-press inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-hover"
                >
                  Create account
                </Link>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-elevated/75 text-charcoal sm:h-11 sm:w-11"
            >
              {isDark ? (
                <Sun className="h-5 w-5 text-amberbrand" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5 text-forest" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-charcoal sm:h-11 sm:w-11"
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
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/explore"
                    className={mobileLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    Explore rides
                  </NavLink>
                  <NavLink
                    to="/publish"
                    className={mobileLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    Publish a ride
                  </NavLink>
                  <NavLink
                    to="/my-rides"
                    className={mobileLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Car className="h-4 w-4" aria-hidden="true" />
                    My rides
                  </NavLink>
                  <NavLink
                    to="/my-bookings"
                    className={mobileLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    My bookings
                  </NavLink>
                  <NavLink
                    to="/profile"
                    className={mobileLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                    Profile
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex min-h-[44px] items-center gap-2.5 rounded-control border border-border px-3 py-2.5 text-left text-sm font-medium text-charcoal hover:bg-elevated"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <NavLink
                    to="/explore"
                    className={mobileLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Find a ride
                  </NavLink>
                  <a
                    href="/#journey"
                    className="flex min-h-[44px] items-center rounded-control px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-elevated"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    The Journey
                  </a>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-forest px-4 text-sm font-semibold text-white"
                    >
                      Create account
                    </Link>
                  </div>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>

      <footer className="border-t border-border bg-surface/90 py-9">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <p className="font-heading text-base font-extrabold text-charcoal">CoVoitCampus</p>
            <p className="text-xs">
              Academic software engineering project for inter-municipality student carpooling.
              Sample listings shown in demo mode are fictional.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-campus">
            <Link to="/explore" className="hover:underline">
              Explore rides
            </Link>
            <Link to="/publish" className="hover:underline">
              Publish a ride
            </Link>
            <a
              href={`${api.baseUrl}/docs`}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              API Docs (/docs)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
