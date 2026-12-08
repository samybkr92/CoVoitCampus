import { useEffect, useRef, useState } from "react";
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
  Moon,
  ShieldCheck,
  Sun,
  Sunrise,
  Users,
} from "lucide-react";

import { api } from "../lib/api";
import { AlgeriaCorridorMap } from "../components/AlgeriaCorridorMap";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RideCard } from "../components/RideCard";
import Scroll3DScene from "../components/Scroll3DScene";
import { useAuth } from "../context/AuthContext";

const SCENARIO_ACTS = [
  { id: "dawn", label: "01 · Dawn", progress: 0.08, icon: Sun },
  { id: "autoroute", label: "02 · Autoroute", progress: 0.34, icon: Car },
  { id: "sunset", label: "03 · Sunset", progress: 0.62, icon: Sunrise },
  { id: "night", label: "04 · Campus Night", progress: 0.88, icon: Moon },
];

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
  const navigate = useNavigate();
  const { user } = useAuth();
  const runwayRef = useRef(null);
  const lockScrollUntilRef = useRef(0);

  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [scrollProgress, setScrollProgress] = useState(0.08);
  const [activeAct, setActiveAct] = useState("dawn");
  const [featuredRides, setFeaturedRides] = useState([]);
  const [loadingRides, setLoadingRides] = useState(true);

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
      if (performance.now() < lockScrollUntilRef.current) return;
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const maxTravel = runway.offsetHeight - window.innerHeight;
      if (maxTravel <= 80) return;

      const traveled = Math.min(Math.max(-rect.top, 0), maxTravel);
      const ratio = traveled / maxTravel;
      const mapped = Number((0.05 + ratio * 0.9).toFixed(4));
      setScrollProgress(mapped);

      if (mapped < 0.24) setActiveAct("dawn");
      else if (mapped < 0.5) setActiveAct("autoroute");
      else if (mapped < 0.76) setActiveAct("sunset");
      else setActiveAct("night");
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

  const handleActSelect = (act) => {
    setActiveAct(act.id);
    setScrollProgress(act.progress);

    const runway = runwayRef.current;
    if (!runway) return;
    const maxTravel = runway.offsetHeight - window.innerHeight;
    if (maxTravel > 80) {
      const ratio = Math.max(0, Math.min(1, (act.progress - 0.05) / 0.9));
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      lockScrollUntilRef.current = performance.now() + 900;
      window.scrollTo({
        top: runwayTop + ratio * maxTravel,
        behavior: "smooth",
      });
    }
  };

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
    <div className="bg-ivory text-charcoal">
      {/* ===================================================================== */}
      {/* 1. CLEAN FULL-BLEED 4-ACT 3D SCENARIO (AUTOROUTE + ALGERIA 3D MAP)    */}
      {/* DiarCare Hero Inspiration: Unobstructed 3D Art + Big Display Title     */}
      {/* ===================================================================== */}
      <section id="journey" ref={runwayRef} className="relative bg-ivory lg:h-[380vh]">
        <div className="relative flex min-h-[620px] flex-col justify-between overflow-hidden lg:sticky lg:top-[66px] lg:h-[calc(100svh-66px)] lg:min-h-[600px]">
          <div className="absolute inset-0 z-0">
            <Scroll3DScene scrollProgress={scrollProgress} className="h-full w-full" />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-44"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.14) 65%, rgba(0,0,0,0) 100%)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
              style={{
                background:
                  "linear-gradient(0deg, #000000 0%, rgba(0,0,0,0.68) 45%, rgba(0,0,0,0) 100%)",
              }}
            />
          </div>

          {/* Proper Centralized Hero Title in Unobstructed Upper Sky */}
          <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pt-6 text-center sm:px-6 sm:pt-8">
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-white/90">
                Algeria · University Carpooling
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold uppercase leading-[0.98] tracking-[-0.03em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-[3.4rem]">
              Share the Road <span className="text-forest">Across Algeria.</span>
            </h1>

            <p className="mx-auto mt-2.5 max-w-lg text-xs leading-relaxed text-white/85 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-sm">
              Verified student carpools from your Wilaya to campus along the Autoroute Est-Ouest.
            </p>
          </div>

          {/* Open Middle Viewport Showcasing Ground Autoroute, Palms, Coupe & Coastal Horizon */}
          <div className="min-h-[210px] flex-1 sm:min-h-[280px]" />

          {/* Bottom Clean DiarCare Floating HUD Strip */}
          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-6 sm:px-6 sm:pb-8">
            <div
              role="group"
              aria-label="4-act Autoroute scenario stage"
              className="flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1 backdrop-blur-md"
            >
              {SCENARIO_ACTS.map((act) => {
                const Icon = act.icon;
                const active = activeAct === act.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => handleActSelect(act)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-forest text-onforest shadow-sm"
                        : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{act.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <a
                href="#search-band"
                className="btn-press inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-forest/50"
              >
                <MapIcon className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                <span>Search route</span>
              </a>
              <Link
                to="/explore"
                className="btn-press inline-flex min-h-[42px] items-center gap-2 rounded-full bg-forest px-5 text-xs font-semibold text-onforest transition-all duration-150 hover:bg-forest-hover"
              >
                <span>Explore rides</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. DIARCARE EDITORIAL INTRO + STAT BOXES + SEARCH CAPSULE             */}
      {/* ===================================================================== */}
      <section
        id="search-band"
        className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20"
      >
        <div className="max-w-4xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-campus">
            AUTOROUTE EST-OUEST · STUDENT NETWORK
          </p>
          <h1 className="mt-3 font-heading text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-[3.35rem]">
            You commute across Algeria every morning. Your classmates share the same highway.
            Connect every empty seat cleanly.
          </h1>
        </div>

        {/* 2 Minimal DiarCare Metric Cards */}
        <div className="mt-8 grid max-w-xl grid-cols-2 gap-3.5">
          <div className="rounded-[20px] border border-border bg-surface p-5 sm:p-6">
            <p className="font-heading text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
              8+
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Wilayas connected: Alger, Boumerdès, Blida, Tipaza, Tizi Ouzou, Béjaïa, Oran
            </p>
          </div>
          <div className="rounded-[20px] border border-border bg-surface p-5 sm:p-6">
            <p className="font-heading text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
              1
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Unified workspace to publish departures, lock seats atomically &amp; track arrivals
            </p>
          </div>
        </div>

        {/* Sleek Search Bar (Uncluttered on pure #000000 canvas) */}
        <form
          onSubmit={handleSearch}
          className="mt-8 rounded-[22px] border border-border bg-surface p-2.5 shadow-window"
        >
          <div className="grid grid-cols-1 items-center gap-2 lg:grid-cols-[1fr_auto_1fr_0.75fr_auto]">
            <LocationAutocomplete
              label="Departure"
              ariaLabel="Departure town"
              hideLabel
              placeholder="From (e.g. Boumerdès, Tipaza)"
              value={departure}
              onChange={setDeparture}
              inputClassName="h-11 rounded-[14px] border-border bg-ivory text-sm text-charcoal placeholder:text-muted/70"
            />

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap departure and campus"
              className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-ivory text-muted transition-colors hover:border-campus/50 hover:text-campus"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <LocationAutocomplete
              label="Destination campus"
              ariaLabel="Destination campus"
              hideLabel
              placeholder="Campus (e.g. USTHB, Alger)"
              value={destination}
              onChange={setDestination}
              inputClassName="h-11 rounded-[14px] border-border bg-ivory text-sm text-charcoal placeholder:text-muted/70"
            />

            <div className="relative flex items-center">
              <Calendar
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted"
                aria-hidden="true"
              />
              <input
                type="date"
                aria-label="Travel date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 w-full rounded-[14px] border border-border bg-ivory pl-10 pr-3 text-sm text-charcoal [color-scheme:dark] focus:border-campus focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="btn-press inline-flex h-11 items-center justify-center gap-2 rounded-[14px] bg-forest px-5 text-sm font-semibold text-onforest transition-all duration-150 hover:bg-forest-hover"
            >
              Find rides
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>

      {/* ===================================================================== */}
      {/* 3. DIARCARE KINETIC DOUBLE MARQUEE                                    */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden border-y border-border bg-ivory py-12 sm:py-16">
        <div className="space-y-3 overflow-hidden select-none">
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE_SOLID, ...MARQUEE_SOLID].map((item, idx) => (
              <span
                key={`solid-${idx}`}
                className="font-display inline-flex items-center gap-8 text-3xl font-bold uppercase tracking-[-0.025em] text-charcoal sm:text-5xl lg:text-6xl"
              >
                <span>{item}</span>
                <span className="text-xl text-campus sm:text-2xl">✦</span>
              </span>
            ))}
          </div>

          <div className="animate-marquee-reverse flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE_OUTLINE, ...MARQUEE_OUTLINE].map((item, idx) => (
              <span
                key={`outline-${idx}`}
                className="font-display text-display-outline inline-flex items-center gap-8 text-3xl font-bold uppercase tracking-[-0.025em] sm:text-5xl lg:text-6xl"
              >
                <span>{item}</span>
                <span className="text-xl text-campus/75 [-webkit-text-stroke:0px] sm:text-2xl">
                  ✦
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 flex justify-center px-4">
          <Link
            to={user ? "/publish" : "/register"}
            className="btn-press inline-flex items-center gap-3 rounded-full border border-border bg-surface/95 py-2 pl-2.5 pr-5 text-sm font-semibold text-charcoal shadow-window transition-all duration-150 hover:border-campus/50"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-onforest">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            {user ? "Publish a campus ride" : "Create student account"}
          </Link>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. INTERACTIVE ALGERIA NATIONAL AUTOROUTE CORRIDOR MAP                */}
      {/* ===================================================================== */}
      <AlgeriaCorridorMap />

      {/* ===================================================================== */}
      {/* 5. DIARCARE HORIZONTAL CONNECTED 4-STEP TIMELINE ("HOW IT WORKS.")    */}
      {/* ===================================================================== */}
      <section id="steps" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              PROCESS
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-[3.25rem]">
              HOW IT WORKS.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            Four clear steps, followed live from your student dashboard.
          </p>
        </div>

        <div className="rounded-[26px] border border-border bg-surface p-7 sm:p-11">
          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
            {/* Continuous connecting line behind step circles on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[22px] right-[22px] top-[21px] hidden h-px bg-border md:block"
            />
            {TIMELINE_STEPS.map((st) => (
              <div key={st.num} className="relative z-10">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-ivory font-mono text-xs font-semibold text-campus">
                  {st.num}
                </span>
                <h3 className="mt-5 font-heading text-base font-bold tracking-tight text-charcoal">
                  {st.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. DIARCARE 4-CARD NUMBERED BENTO GRID ("EVERYTHING, ON ROUTE.")      */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              INFRASTRUCTURE
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-[3.25rem]">
              EVERYTHING, ON ROUTE.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            Engineered concurrency protection and transparent pricing across all corridors.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {BENTO_FEATURES.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.num}
                className="group flex min-h-[275px] flex-col justify-between rounded-[22px] border border-border bg-surface p-6 transition-colors duration-150 hover:border-campus/35"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-elevated text-charcoal">
                    <Icon className="h-4 w-4 text-campus" aria-hidden="true" />
                  </div>
                  <span className="font-display select-none text-[3.2rem] font-bold leading-[0.85] tracking-[-0.04em] text-charcoal/[0.07]">
                    {step.num}
                  </span>
                </div>

                <div className="my-5">
                  <h3 className="font-heading text-lg font-bold tracking-[-0.02em] text-charcoal">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.desc}</p>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-4">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                    {step.meta}
                  </span>
                  <Link
                    to={step.to}
                    aria-label={`${step.title} — continue`}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 ${
                      step.highlight
                        ? "bg-forest text-onforest shadow-sm group-hover:bg-forest-hover"
                        : "border border-border bg-elevated text-charcoal group-hover:border-campus/50 group-hover:text-campus"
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
      {/* 7. DIARCARE 3-CARD COMPARISON ("ZERO COMMITMENT.") W/ INVERTED CENTER */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              FLEXIBLE MODES
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-[3.25rem]">
              ZERO COMMITMENT.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            Switch freely between passenger requests, comfort front seats, and driver offers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {RIDE_MODES.map((mode) => (
            <article
              key={mode.id}
              className={`rounded-[24px] border p-7 sm:p-8 ${
                mode.featured
                  ? "border-forest/60 bg-[#FDF2F6] text-[#090709] shadow-windowLg"
                  : "border-border bg-surface text-charcoal"
              }`}
            >
              <h3 className="font-heading text-xl font-bold tracking-tight">{mode.title}</h3>
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  mode.featured ? "text-[#3D3137]" : "text-muted"
                }`}
              >
                {mode.subtitle}
              </p>

              <ul className="mt-6 space-y-3">
                {mode.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-xs">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        mode.featured ? "text-[#090709]" : "text-campus"
                      }`}
                      aria-hidden="true"
                    />
                    <span className={mode.featured ? "font-medium text-[#181216]" : "text-muted"}>
                      {perk}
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
            className="btn-press inline-flex items-center gap-3 rounded-full border border-border bg-surface/95 py-2 pl-2.5 pr-5 text-sm font-semibold text-charcoal shadow-window transition-all duration-150 hover:border-campus/50"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-onforest">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            Start riding on campus routes
          </Link>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 8. LIVE DEPARTURES BOARD                                              */}
      {/* ===================================================================== */}
      <section
        id="live-rides"
        className="mx-auto max-w-6xl border-t border-border px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              LIVE DEPARTURES
            </p>
            <h2 className="font-heading mt-1.5 text-2xl font-bold tracking-[-0.025em] text-charcoal sm:text-3xl">
              Upcoming campus rides
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-charcoal transition-colors hover:border-campus/50 hover:text-campus"
          >
            View all rides
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loadingRides ? (
          <div className="space-y-3.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-[20px] border border-border bg-surface"
              />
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
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[12px] border border-border bg-elevated text-muted">
              <Car className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-heading text-base font-bold text-charcoal">
              No upcoming rides posted yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              Be the first student driver on your corridor today and split fuel costs fairly.
            </p>
            <Link
              to="/publish"
              className="btn-press mt-5 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-onforest transition-colors hover:bg-forest-hover"
            >
              Publish a ride
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

export default LandingPage;
