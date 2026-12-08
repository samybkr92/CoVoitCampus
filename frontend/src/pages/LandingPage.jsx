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
  { id: "night", label: "01 · Night", progress: 0.08, icon: Moon },
  { id: "sunset", label: "02 · Sunset", progress: 0.36, icon: Sunrise },
  { id: "dawn", label: "03 · Dawn", progress: 0.64, icon: Sun },
  { id: "highway", label: "04 · Horizon", progress: 0.9, icon: Car },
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
  const [activeAct, setActiveAct] = useState("night");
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

      if (mapped < 0.24) setActiveAct("night");
      else if (mapped < 0.5) setActiveAct("sunset");
      else if (mapped < 0.76) setActiveAct("dawn");
      else setActiveAct("highway");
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
    <div className="bg-black text-white">
      {/* ===================================================================== */}
      {/* 1. CLEAN FULL-BLEED 4-ACT 3D SCENARIO (COVOITCAMPUS BEHIND TREES)     */}
      {/* ===================================================================== */}
      <section id="journey" ref={runwayRef} className="relative bg-black lg:h-[380vh]">
        <div className="relative flex min-h-[620px] flex-col justify-between overflow-hidden lg:sticky lg:top-[68px] lg:h-[calc(100svh-68px)] lg:min-h-[600px]">
          <div className="absolute inset-0 z-0">
            <Scroll3DScene scrollProgress={scrollProgress} className="h-full w-full" />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
              style={{
                background:
                  "linear-gradient(0deg, #000000 0%, rgba(0,0,0,0.62) 45%, rgba(0,0,0,0) 100%)",
              }}
            />
          </div>

          {/* Unobstructed full-bleed viewport showcasing Crescent Moon, Stars, Giant COVOITCAMPUS behind Palms/Cypresses & Autoroute */}
          <div className="min-h-[420px] flex-1 sm:min-h-[500px]" />

          {/* Bottom Clean Floating Pill Strip matching Screenshots 4 & 5 */}
          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-6 sm:px-6 sm:pb-8">
            <div
              role="group"
              aria-label="4-act Autoroute scenario stage"
              className="flex flex-wrap items-center gap-1 rounded-full border border-white/[0.12] bg-black/80 p-1 backdrop-blur-md"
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
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-[#F8C2D6] text-black shadow-sm"
                        : "text-[#9A9AA4] hover:bg-white/[0.07] hover:text-white"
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
                className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/[0.15] bg-black/80 px-4 text-xs font-medium text-white backdrop-blur-md transition-colors hover:border-[#F8C2D6]/50"
              >
                <MapIcon className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                <span>Search route</span>
              </a>
              <Link
                to="/explore"
                className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#F8C2D6] px-5 text-xs font-semibold text-black transition-all duration-150 hover:bg-[#FCE0EB]"
              >
                <span>Explore rides</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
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
            AUTOROUTE EST-OUEST &middot; STUDENT NETWORK
          </p>
          <h1 className="mt-3 font-heading text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.35rem]">
            You commute across Algeria every morning. Your classmates share the same highway.
            Connect every empty seat cleanly.
          </h1>
        </div>

        {/* 2 Compact Bento Metric Cards (exact Screenshot 2 proportions) */}
        <div className="mt-8 grid max-w-[460px] grid-cols-2 gap-3.5">
          <div className="window-shell p-5 sm:p-6">
            <p className="font-heading text-3xl font-bold tracking-tight text-white sm:text-[2.1rem]">
              8+
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#7E7E87]">
              Wilayas linked: Alger, Boumerdès, Blida, Tipaza, Tizi Ouzou, Béjaïa, Oran
            </p>
          </div>
          <div className="window-shell p-5 sm:p-6">
            <p className="font-heading text-3xl font-bold tracking-tight text-white sm:text-[2.1rem]">
              1
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#7E7E87]">
              Unified workspace to publish departures, lock seats atomically &amp; track arrivals
            </p>
          </div>
        </div>

        {/* Clean Route Search Bar Window */}
        <form onSubmit={handleSearch} className="window-shell mt-8 p-2.5">
          <div className="grid grid-cols-1 items-center gap-2 lg:grid-cols-[1fr_auto_1fr_0.75fr_auto]">
            <LocationAutocomplete
              label="Departure"
              ariaLabel="Departure town"
              hideLabel
              placeholder="From (e.g. Boumerdès, Tipaza)"
              value={departure}
              onChange={setDeparture}
              inputClassName="h-11 rounded-[12px] border-white/[0.08] bg-black text-sm text-white placeholder:text-[#6D6D75]"
            />

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap departure and campus"
              className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.09] bg-black text-[#8A8A93] transition-colors hover:border-[#F8C2D6]/50 hover:text-[#F8C2D6]"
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
              inputClassName="h-11 rounded-[12px] border-white/[0.08] bg-black text-sm text-white placeholder:text-[#6D6D75]"
            />

            <div className="relative flex items-center">
              <Calendar
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#7E7E87]"
                aria-hidden="true"
              />
              <input
                type="date"
                aria-label="Travel date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 w-full rounded-[12px] border border-white/[0.08] bg-black pl-10 pr-3 text-sm text-white [color-scheme:dark] focus:border-[#F8C2D6] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="btn-press inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-[#F8C2D6] px-5 text-sm font-semibold text-black transition-all duration-150 hover:bg-[#FCE0EB]"
            >
              Find rides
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
                <span>{item}</span>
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
                <span>{item}</span>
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
            {user ? "Publish a campus ride" : "Create student account"}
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
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#7E7E87]">
              PROCESS
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.25rem]">
              HOW IT WORKS.
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#7E7E87]">
            Four clear steps, followed live from your student workspace.
          </p>
        </div>

        <div className="window-shell rounded-[24px] p-7 sm:p-11">
          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[22px] right-[22px] top-[20px] hidden h-px bg-white/[0.1] md:block"
            />
            {TIMELINE_STEPS.map((st) => (
              <div key={st.num} className="relative z-10">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.16] bg-[#131316] font-mono text-xs font-medium text-white">
                  {st.num}
                </span>
                <h3 className="mt-5 font-heading text-base font-semibold tracking-tight text-white">
                  {st.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#7E7E87]">{st.desc}</p>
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
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#7E7E87]">
              INFRASTRUCTURE
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.25rem]">
              EVERYTHING, ON ROUTE.
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#7E7E87]">
            Engineered concurrency protection and transparent pricing across all corridors.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {BENTO_FEATURES.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.num}
                className="group flex min-h-[325px] flex-col justify-between rounded-[22px] border border-white/[0.08] bg-[#0B0B0D] p-6 transition-colors duration-150 hover:border-[#F8C2D6]/35"
              >
                <div className="flex items-start justify-between">
                  <div className="window-icon-badge flex h-10 w-10 items-center justify-center text-[#A0A0AA]">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </div>
                  <span className="font-display select-none text-[3.35rem] font-bold leading-[0.82] tracking-[-0.04em] text-white/[0.055]">
                    {step.num}
                  </span>
                </div>

                <div className="my-6 mt-auto">
                  <h3 className="font-heading text-[19px] font-semibold tracking-[-0.015em] text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#7E7E87]">{step.desc}</p>
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.07] pt-4">
                  <span className="font-mono text-[11px] font-medium text-[#B8B8C2]">
                    {step.meta}
                  </span>
                  <Link
                    to={step.to}
                    aria-label={`${step.title} — continue`}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 ${
                      step.highlight
                        ? "bg-[#F8C2D6] text-black shadow-sm group-hover:bg-[#FCE0EB]"
                        : "border border-white/[0.12] bg-[#141418] text-white/80 group-hover:border-[#F8C2D6]/50 group-hover:text-[#F8C2D6]"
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
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#7E7E87]">
              FLEXIBLE MODES
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.25rem]">
              ZERO COMMITMENT.
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#7E7E87]">
            Switch freely between passenger requests, comfort front seats, and driver offers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {RIDE_MODES.map((mode) => (
            <article
              key={mode.id}
              className={`rounded-[22px] border p-7 sm:p-8 ${
                mode.featured
                  ? "border-[#F8C2D6] bg-[#F8C2D6] text-black shadow-windowLg"
                  : "border-white/[0.08] bg-[#0B0B0D] text-white"
              }`}
            >
              <h3 className="font-heading text-xl font-semibold tracking-tight">{mode.title}</h3>
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  mode.featured ? "text-[#291E24]" : "text-[#7E7E87]"
                }`}
              >
                {mode.subtitle}
              </p>

              <ul className="mt-6 space-y-3">
                {mode.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-xs">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        mode.featured ? "text-black" : "text-[#8A8A93]"
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={mode.featured ? "font-medium text-[#110D10]" : "text-[#9A9AA4]"}
                    >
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
            className="btn-press inline-flex items-center gap-3 rounded-full border border-white/[0.12] bg-[#0B0B0D]/95 py-2 pl-2.5 pr-5 text-sm font-medium text-white shadow-window transition-all duration-150 hover:border-[#F8C2D6]/50"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F8C2D6] text-black">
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
        className="mx-auto max-w-6xl border-t border-white/[0.07] px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#7E7E87]">
              LIVE DEPARTURES
            </p>
            <h2 className="font-heading mt-1.5 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
              Upcoming campus rides
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#0B0B0D] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#F8C2D6]/50 hover:text-[#F8C2D6]"
          >
            View all rides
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
              No upcoming rides posted yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#7E7E87]">
              Be the first student driver on your corridor today and split fuel costs fairly.
            </p>
            <Link
              to="/publish"
              className="btn-press mt-5 inline-flex items-center gap-2 rounded-full bg-[#F8C2D6] px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-[#FCE0EB]"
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
