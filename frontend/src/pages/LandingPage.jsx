import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Compass,
  Map as MapIcon,
  ShieldCheck,
  Users,
} from "lucide-react";

import { api } from "../lib/api";
import { AlgeriaCorridorMap } from "../components/AlgeriaCorridorMap";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RideCard } from "../components/RideCard";
import { MobileHero } from "../components/MobileHero";
import { JourneyHud } from "../components/JourneyHud";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";

const Scroll3DScene = lazy(() => import("../components/Scroll3DScene"));

const TIMELINE_STEPS = [
  {
    num: "01",
    title: "Pick your corridor",
    desc: "Select departure town, Algerian university gate, and target arrival hour.",
  },
  {
    num: "02",
    title: "Compare seats",
    desc: "Inspect exact driver departure window, OSRM road distance, and transparent DZD fare.",
  },
  {
    num: "03",
    title: "Atomic reservation",
    desc: "Lock 1 to 4 seats or Front Comfort; remaining capacity updates safely without collisions.",
  },
  {
    num: "04",
    title: "Track confirmation",
    desc: "Follow status updates live from pending review through confirmed campus meetup.",
  },
];

const BENTO_FEATURES = [
  {
    num: "01",
    title: "Post or search",
    desc: "Match exact origin towns, Algerian university gates, and departure hours in seconds.",
    meta: "Instant matching",
    to: "/explore",
    icon: Compass,
    highlight: false,
  },
  {
    num: "02",
    title: "Lock your seats",
    desc: "Optimistic concurrency checks ensure zero double-bookings on high-demand departures.",
    meta: "Atomic capacity",
    to: "/explore",
    icon: CheckCircle2,
    highlight: true,
  },
  {
    num: "03",
    title: "Verified campus",
    desc: "Drivers and passengers collaborate inside authenticated university profile spaces.",
    meta: "Student trust",
    to: "/publish",
    icon: ShieldCheck,
    highlight: false,
  },
  {
    num: "04",
    title: "Zero commission",
    desc: "Transparent fuel-cost sharing calibrated directly to Algerian highway distances.",
    meta: "Fair DZD split",
    to: "/my-bookings",
    icon: Users,
    highlight: false,
  },
];

const RIDE_MODES = [
  {
    id: "standard",
    title: "Standard seat",
    subtitle: "Affordable daily rideshare across Northern Wilayas with full live route tracking.",
    featured: false,
    perks: [
      "Filter by corridor, time window & DZD cap",
      "Lock 1 to 4 rear passenger seats at once",
      "Real-time status tracking in My Bookings",
      "Free cancellation up to 2h before departure",
    ],
  },
  {
    id: "comfort",
    title: "Front comfort",
    subtitle: "Guaranteed front-row seat along the autoroute with one-time transparent pricing.",
    featured: true,
    perks: [
      "Reserved front passenger legroom & view",
      "Exact +25% surcharge calculated automatically",
      "Surcharge applied once regardless of group size",
      "Locked DZD fare snapshot saved on request",
    ],
  },
  {
    id: "driver",
    title: "Student driver",
    subtitle: "Turn your empty car seats along the Autoroute Est-Ouest into shared fuel savings.",
    featured: false,
    perks: [
      "4-step guided trip publishing with map pins",
      "Smart fuel-price estimator per km in DZD",
      "2-hour schedule conflict guard protects bookings",
      "One-tap request approval from KPI dashboard",
    ],
  },
];

const MARQUEE_SOLID = [
  "ALGER · USTHB",
  "BOUMERDÈS",
  "BLIDA SOUMAÂ",
  "TIPAZA",
  "TIZI OUZOU",
  "BÉJAÏA",
  "ORAN",
  "CONSTANTINE",
];

const MARQUEE_OUTLINE = [
  "AUTOROUTE EST-OUEST",
  "GOLDEN SUNSET",
  "STARRY NIGHT ARRIVAL",
  "VERIFIED CAMPUSES",
  "ATOMIC BOOKINGS",
  "ZERO COMMISSION",
];

export function LandingPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { user } = useAuth();
  const runwayRef = useRef(null);

  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [scrollProgress, setScrollProgress] = useState(0.08);
  const [featuredRides, setFeaturedRides] = useState([]);
  const [loadingRides, setLoadingRides] = useState(true);
  const [isDesktop3D, setIsDesktop3D] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e) => setIsDesktop3D(e.matches);
    setIsDesktop3D(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .searchRides({ limit: 3, page: 1 })
      .then((res) => {
        if (active) setFeaturedRides(res.items || []);
      })
      .catch(() => {
        if (active) setFeaturedRides([]);
      })
      .finally(() => {
        if (active) setLoadingRides(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let rafId = null;

    const updateProgressFromScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const maxTravel = runway.offsetHeight - window.innerHeight;
      if (maxTravel <= 80) return;

      const traveled = Math.min(Math.max(-rect.top, 0), maxTravel);
      const ratio = traveled / maxTravel;
      const mapped = Number((0.05 + ratio * 0.9).toFixed(4));
      setScrollProgress(mapped);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateProgressFromScroll();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleSwap = () => {
    setDeparture(destination);
    setDestination(departure);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (departure.trim()) params.set("departure", departure.trim());
    if (destination.trim()) params.set("destination", destination.trim());
    if (date) params.set("date", date);
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="bg-black text-white">
      {/* ===================================================================== */}
      {/* 1. CLEAN FULL-BLEED 4-ACT 3D SCENARIO (COVOITCAMPUS BEHIND TREES)     */}
      {/* ===================================================================== */}
      <section
        id="journey"
        ref={runwayRef}
        className="relative bg-black h-[250vh] md:h-[330vh] lg:h-[380vh]"
      >
        <div className="sticky top-[68px] h-[calc(100svh-68px)] min-h-[560px] overflow-hidden">
          <div className="absolute inset-0 z-0">
            {isDesktop3D ? (
              <>
                <Suspense fallback={<div className="h-full w-full bg-black" />}>
                  <Scroll3DScene scrollProgress={scrollProgress} className="h-full w-full" />
                </Suspense>
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
                  style={{
                    background:
                      "linear-gradient(0deg, #000000 0%, rgba(0,0,0,0.62) 45%, rgba(0,0,0,0) 100%)",
                  }}
                />
              </>
            ) : (
              <MobileHero progress={scrollProgress} />
            )}
          </div>

          {isDesktop3D && (
            <div className="absolute inset-x-0 bottom-0 z-10 mx-auto flex w-full max-w-6xl items-end justify-between gap-4 px-4 pb-6 sm:px-6 sm:pb-8">
              <JourneyHud progress={scrollProgress} />
              <div className="flex items-center gap-2.5">
                <a
                  href="#search-band"
                  className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-full bg-black/80 px-4 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:ring-[#F8C2D6]/50"
                >
                  <MapIcon className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                  <span>{t("Search route")}</span>
                </a>
                <Link
                  to="/explore"
                  className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#F8C2D6] px-5 text-xs font-semibold text-[#0B0B0B] transition-all duration-150 hover:bg-[#FCE0EB]"
                >
                  <span>{t("Explore rides")}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. EDITORIAL STATEMENT + 2 STAT TILES + SEARCH WINDOW (Screenshot 2)  */}
      {/* ===================================================================== */}
      <section
        id="search-band"
        className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20"
      >
        <div className="max-w-4xl">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#F8C2D6]">
            {t("AUTOROUTE EST-OUEST · STUDENT NETWORK")}
          </p>
          <h1 className="font-wide mt-3 text-3xl font-semibold leading-[1.1] tracking-[-0.025em] text-white sm:text-5xl lg:text-[3.1rem]">
            {t(
              "You commute across Algeria every morning. Your classmates share the same highway. Connect every empty seat cleanly."
            )}
          </h1>
        </div>

        {/* 2 Compact Bento Metric Cards (exact Screenshot 2 proportions) */}
        <div className="mt-8 grid max-w-[460px] grid-cols-2 gap-4">
          <div className="window-shell p-6">
            <p className="font-wide text-3xl font-semibold tracking-tight text-white sm:text-[2.1rem]">
              8+
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-white/45">
              {t("Wilayas linked: Alger, Boumerdès, Blida, Tipaza, Tizi Ouzou, Béjaïa, Oran")}
            </p>
          </div>
          <div className="window-shell p-6">
            <p className="font-wide text-3xl font-semibold tracking-tight text-white sm:text-[2.1rem]">
              1
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-white/45">
              {t("Unified workspace to publish departures, lock seats atomically & track arrivals")}
            </p>
          </div>
        </div>

        {/* Clean Route Search Bar Window */}
        <form onSubmit={handleSearch} className="window-shell mt-8 p-2.5">
          <div className="grid grid-cols-1 items-center gap-2 lg:grid-cols-[1fr_auto_1fr_0.75fr_auto]">
            <LocationAutocomplete
              label={t("Departure")}
              ariaLabel={t("Departure town")}
              hideLabel
              placeholder={t("From (e.g. Boumerdès, Tipaza)")}
              value={departure}
              onChange={setDeparture}
              inputClassName="h-11 rounded-full bg-[#090909] text-sm text-white ring-1 ring-white/10 placeholder:text-white/35"
            />

            <button
              type="button"
              onClick={handleSwap}
              aria-label={t("Swap departure and campus")}
              className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.04] text-white/60 ring-1 ring-white/10 transition-colors hover:text-[#F8C2D6]"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <LocationAutocomplete
              label={t("Destination campus")}
              ariaLabel={t("Destination campus")}
              hideLabel
              placeholder={t("Campus (e.g. USTHB, Alger)")}
              value={destination}
              onChange={setDestination}
              inputClassName="h-11 rounded-full bg-[#090909] text-sm text-white ring-1 ring-white/10 placeholder:text-white/35"
            />

            <div className="relative flex items-center">
              <Calendar
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/45"
                aria-hidden="true"
              />
              <input
                type="date"
                aria-label={t("Travel date")}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 w-full rounded-full bg-[#090909] pl-10 pr-3 text-sm text-white ring-1 ring-white/10 [color-scheme:dark] focus:outline-none focus:ring-[#F8C2D6]/60"
              />
            </div>

            <button
              type="submit"
              className="btn-press inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#F8C2D6] px-6 text-sm font-semibold text-[#0B0B0B] transition-all duration-150 hover:bg-[#FCE0EB]"
            >
              {t("Find rides")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>

      {/* ===================================================================== */}
      {/* 3. KINETIC DUAL MARQUEE BAND + FLOATING PILL CTA (Screenshot 2)       */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden border-y border-white/[0.07] bg-black py-12 sm:py-16">
        <div className="space-y-3 overflow-hidden select-none">
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE_SOLID, ...MARQUEE_SOLID].map((item, idx) => (
              <span
                key={`solid-${idx}`}
                className="font-display inline-flex items-center gap-8 text-3xl font-bold uppercase tracking-[-0.025em] text-white sm:text-5xl lg:text-6xl"
              >
                <span>{t(item)}</span>
                <span className="text-xl text-[#F8C2D6] sm:text-2xl">✦</span>
              </span>
            ))}
          </div>

          <div className="animate-marquee-reverse flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE_OUTLINE, ...MARQUEE_OUTLINE].map((item, idx) => (
              <span
                key={`outline-${idx}`}
                className="font-display text-display-outline inline-flex items-center gap-8 text-3xl font-bold uppercase tracking-[-0.025em] sm:text-5xl lg:text-6xl"
              >
                <span>{t(item)}</span>
                <span className="text-xl text-[#F8C2D6]/75 [-webkit-text-stroke:0px] sm:text-2xl">
                  ✦
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 flex justify-center px-4">
          <Link
            to={user ? "/publish" : "/register"}
            className="btn-press inline-flex items-center gap-3 rounded-full border border-white/[0.12] bg-[#0B0B0D]/95 py-2 pl-2.5 pr-5 text-sm font-medium text-white shadow-windowLg transition-all duration-150 hover:border-[#F8C2D6]/50"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F8C2D6] text-black">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            {user ? t("Publish a campus ride") : t("Create student account")}
          </Link>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. INTERACTIVE ALGERIA NATIONAL AUTOROUTE CORRIDOR MAP                */}
      {/* ===================================================================== */}
      <AlgeriaCorridorMap />

      {/* ===================================================================== */}
      {/* 5. CONNECTED 4-STEP TIMELINE ("HOW IT WORKS." - Screenshot 5)         */}
      {/* ===================================================================== */}
      <section id="steps" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-white/45">
              {t("PROCESS")}
            </p>
            <h2 className="font-wide mt-2 text-3xl font-semibold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-5xl lg:text-[3.25rem]">
              {t("HOW IT WORKS.")}
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-white/45">
            {t("Four clear steps, followed live from your student workspace.")}
          </p>
        </div>

        <div className="window-shell p-7 sm:p-11">
          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[22px] right-[22px] top-[20px] hidden h-px bg-white/[0.08] md:block"
            />
            {TIMELINE_STEPS.map((st) => (
              <div key={st.num} className="relative z-10">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#181818] font-mono text-xs font-medium text-white ring-1 ring-white/10">
                  {st.num}
                </span>
                <h3 className="mt-5 font-sans text-base font-semibold tracking-tight text-white">
                  {t(st.title)}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/45">{t(st.desc)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. 4-CARD NUMBERED BENTO GRID ("EVERYTHING, ON ROUTE." - Screenshot 3) */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-white/45">
              {t("INFRASTRUCTURE")}
            </p>
            <h2 className="font-wide mt-2 text-3xl font-semibold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-5xl lg:text-[3.25rem]">
              {t("EVERYTHING, ON ROUTE.")}
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-white/45">
            {t("Engineered concurrency protection and transparent pricing across all corridors.")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {BENTO_FEATURES.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.num}
                className="window-shell group flex min-h-[325px] flex-col justify-between p-6 transition-colors duration-150 hover:ring-[#F8C2D6]/35"
              >
                <div className="flex items-start justify-between">
                  <div className="window-icon-badge flex h-10 w-10 items-center justify-center text-white/60">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </div>
                  <span className="font-wide select-none text-[3.35rem] font-semibold leading-[0.82] tracking-[-0.04em] text-white/[0.055]">
                    {step.num}
                  </span>
                </div>

                <div className="my-6 mt-auto">
                  <h3 className="font-sans text-[19px] font-semibold tracking-[-0.015em] text-white">
                    {t(step.title)}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-white/45">{t(step.desc)}</p>
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] pt-4">
                  <span className="font-mono text-[11px] font-medium text-white/70">
                    {t(step.meta)}
                  </span>
                  <Link
                    to={step.to}
                    aria-label={`${t(step.title)} — ${t("continue")}`}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 ${
                      step.highlight
                        ? "bg-[#F8C2D6] text-[#0B0B0B] shadow-sm group-hover:bg-[#FCE0EB]"
                        : "bg-white/[0.05] text-white/80 ring-1 ring-white/[0.08] group-hover:text-[#F8C2D6]"
                    }`}
                  >
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7. 3-CARD COMPARISON ("ZERO COMMITMENT." - Screenshot 5)              */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-white/45">
              {t("FLEXIBLE MODES")}
            </p>
            <h2 className="font-wide mt-2 text-3xl font-semibold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-5xl lg:text-[3.25rem]">
              {t("ZERO COMMITMENT.")}
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-white/45">
            {t("Switch freely between passenger requests, comfort front seats, and driver offers.")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {RIDE_MODES.map((mode) => (
            <article
              key={mode.id}
              className={`rounded-3xl p-7 sm:p-8 ${
                mode.featured
                  ? "bg-[#F8C2D6] text-[#0B0B0B] shadow-windowLg"
                  : "bg-[#0E0E0E] text-white ring-1 ring-white/[0.06]"
              }`}
            >
              <h3 className="font-sans text-xl font-semibold tracking-tight">{t(mode.title)}</h3>
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  mode.featured ? "text-[#291E24]" : "text-white/45"
                }`}
              >
                {t(mode.subtitle)}
              </p>

              <ul className="mt-6 space-y-3">
                {mode.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-xs">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        mode.featured ? "text-[#0B0B0B]" : "text-white/50"
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={mode.featured ? "font-medium text-[#110D10]" : "text-white/65"}
                    >
                      {t(perk)}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-7 flex justify-center">
          <Link
            to="/explore"
            className="btn-press inline-flex items-center gap-3 rounded-full bg-[#0E0E0E] py-2 pl-2.5 pr-5 text-sm font-medium text-white shadow-window ring-1 ring-white/10 transition-all duration-150 hover:ring-[#F8C2D6]/50"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F8C2D6] text-[#0B0B0B]">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            {t("Start riding on campus routes")}
          </Link>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 8. LIVE DEPARTURES BOARD                                              */}
      {/* ===================================================================== */}
      <section
        id="live-rides"
        className="mx-auto max-w-6xl border-t border-white/[0.07] px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#7E7E87]">
              {t("LIVE DEPARTURES")}
            </p>
            <h2 className="font-heading mt-1.5 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
              {t("Upcoming campus rides")}
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#0B0B0D] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#F8C2D6]/50 hover:text-[#F8C2D6]"
          >
            {t("View all rides")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loadingRides ? (
          <div className="space-y-3.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="window-shell h-32 animate-pulse" />
            ))}
          </div>
        ) : featuredRides.length > 0 ? (
          <div className="space-y-3.5">
            {featuredRides.map((ride) => (
              <RideCard key={ride.id} ride={ride} />
            ))}
          </div>
        ) : (
          <div className="window-dashed px-6 py-12 text-center">
            <div className="window-icon-badge mx-auto mb-3 flex h-11 w-11 items-center justify-center text-[#8A8A93]">
              <Car className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-heading text-base font-semibold text-white">
              {t("No upcoming rides posted yet")}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#7E7E87]">
              {t("Be the first student driver on your corridor today and split fuel costs fairly.")}
            </p>
            <Link
              to="/publish"
              className="btn-press mt-5 inline-flex items-center gap-2 rounded-full bg-[#F8C2D6] px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-[#FCE0EB]"
            >
              {t("Publish a ride")}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

export default LandingPage;
