import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Car,
  CheckCircle2,
  Compass,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Users,
} from "lucide-react";

import { api } from "../lib/api";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RideCard } from "../components/RideCard";
import Scroll3DScene from "../components/Scroll3DScene";
import { useAuth } from "../context/AuthContext";

const SKY_PRESETS = [
  { id: "morning", label: "Morning", progress: 0.1, icon: Sun },
  { id: "sunset", label: "Sunset", progress: 0.52, icon: Sunrise },
  { id: "night", label: "Night", progress: 0.88, icon: Moon },
];

const BENTO_STEPS = [
  {
    num: "01",
    title: "Post or search",
    desc: "Match exact origin towns, Algerian university gates, and departure hours in one search.",
    meta: "Instant matching",
    to: "/explore",
    icon: Compass,
    highlight: false,
  },
  {
    num: "02",
    title: "Lock your seats",
    desc: "Request 1 to 4 seats atomically with optimistic concurrency protection—zero double-bookings.",
    meta: "Atomic capacity",
    to: "/explore",
    icon: CheckCircle2,
    highlight: true,
  },
  {
    num: "03",
    title: "Verified campus",
    desc: "Every driver and passenger operates inside authenticated university profiles and trip history.",
    meta: "Student trust",
    to: "/publish",
    icon: ShieldCheck,
    highlight: false,
  },
  {
    num: "04",
    title: "Arrive on time",
    desc: "Track live confirmation status from pending review to accepted meetup straight to campus.",
    meta: "Zero commission",
    to: "/my-bookings",
    icon: Users,
    highlight: false,
  },
];

const MARQUEE_SOLID = [
  "BOUMERDÈS",
  "USTHB BAB EZZOUAR",
  "ALGER CENTRE",
  "BLIDA SAAD DAHLEB",
  "TIZI OUZOU",
  "TIPAZA",
  "ZÉRALDA",
  "BÉJAÏA",
];

const MARQUEE_OUTLINE = [
  "MORNING DEPARTURES",
  "GOLDEN SUNSET",
  "STARRY NIGHT RETURNS",
  "VERIFIED CAMPUSES",
  "ATOMIC BOOKINGS",
  "DIRECT CORRIDORS",
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const runwayRef = useRef(null);
  const lockScrollUntilRef = useRef(0);

  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [scrollProgress, setScrollProgress] = useState(0.1);
  const [activeSky, setActiveSky] = useState("morning");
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
      const mapped = Number((0.06 + ratio * 0.88).toFixed(4));
      setScrollProgress(mapped);

      if (mapped < 0.34) setActiveSky("morning");
      else if (mapped < 0.7) setActiveSky("sunset");
      else setActiveSky("night");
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

  const handleSkySelect = (preset) => {
    setActiveSky(preset.id);
    setScrollProgress(preset.progress);

    const runway = runwayRef.current;
    if (!runway) return;
    const maxTravel = runway.offsetHeight - window.innerHeight;
    if (maxTravel > 80) {
      const ratio = Math.max(0, Math.min(1, (preset.progress - 0.06) / 0.88));
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      lockScrollUntilRef.current = performance.now() + 850;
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
      {/* FULL-BLEED 3D HERO + CENTRALIZED TITLE & SEARCH */}
      <section id="journey" ref={runwayRef} className="relative bg-ivory lg:h-[225vh]">
        <div className="relative flex min-h-[700px] flex-col justify-between overflow-hidden lg:sticky lg:top-[66px] lg:h-[calc(100svh-66px)] lg:min-h-[600px]">
          {/* Full-screen Blender 3D Canvas */}
          <div className="absolute inset-0 z-0">
            <Scroll3DScene scrollProgress={scrollProgress} className="h-full w-full" />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-36"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.12) 60%, rgba(0,0,0,0) 100%)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-64"
              style={{
                background:
                  "linear-gradient(0deg, #000000 0%, rgba(0,0,0,0.82) 38%, rgba(0,0,0,0) 100%)",
              }}
            />
          </div>

          {/* Monumental DiarCare-style Display Watermark Behind Foreground Controls */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[35%] z-[1] flex select-none justify-center overflow-hidden px-4 sm:top-[33%]"
          >
            <span className="font-display whitespace-nowrap text-[clamp(2.2rem,8.4vw,7.4rem)] font-extrabold uppercase leading-none tracking-[-0.04em] text-white/[0.08]">
              COVOITCAMPUS
            </span>
          </div>

          {/* Top-Center Clean Hero Headline */}
          <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pt-8 text-center sm:px-6 sm:pt-10">
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-white/95">
                Campus Carpooling · Algeria
              </span>
            </div>

            <h1 className="font-heading text-4xl font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-[3.75rem] lg:leading-[1.03]">
              Share the road{" "}
              <span className="font-serif font-normal italic text-forest">to campus.</span>
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/90 drop-shadow-[0_1px_12px_rgba(0,0,0,0.6)] sm:text-[15px]">
              Verified student commutes across Boumerdès, USTHB, and Algiers — morning arrivals to
              starry night returns.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/explore"
                className="btn-press inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-onforest transition-all duration-150 hover:bg-forest-hover"
              >
                Explore rides
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to={user ? "/publish" : "/register"}
                className="btn-press inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/60 px-5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:border-white/40 hover:bg-black/80"
              >
                <Car className="h-4 w-4 text-forest" aria-hidden="true" />
                {user ? "Offer seats" : "Join campus"}
              </Link>
            </div>
          </div>

          {/* Open center runway showcasing the modernist 3D campus pavilion, palms, clouds & car */}
          <div className="min-h-[120px] flex-1 sm:min-h-[175px] lg:min-h-[150px]" />

          {/* Bottom Anchor: Sky Phase Selector Pills + Clean Search Capsule */}
          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-5 sm:px-6 sm:pb-7">
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2 sm:justify-between">
              <div
                role="group"
                aria-label="Scene time of day"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/70 p-1 backdrop-blur-md"
              >
                {SKY_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const active = activeSky === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSkySelect(preset)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-150 ${
                        active
                          ? "bg-forest text-onforest shadow-sm"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-white/70 backdrop-blur-md sm:inline-flex">
                Scroll or switch sky stage
              </span>
            </div>

            <form
              onSubmit={handleSearch}
              className="rounded-[22px] border border-white/15 bg-[#0B0B0D]/90 p-2 shadow-windowLg backdrop-blur-xl sm:p-2.5"
            >
              <div className="grid grid-cols-1 items-center gap-2 lg:grid-cols-[1fr_auto_1fr_0.75fr_auto]">
                <LocationAutocomplete
                  label="Departure"
                  ariaLabel="Departure town"
                  hideLabel
                  dropdownDirection="up"
                  placeholder="From (e.g. Boumerdès, Tipaza)"
                  value={departure}
                  onChange={setDeparture}
                  inputClassName="h-11 rounded-[14px] border-white/10 bg-black/75 text-sm text-white placeholder:text-white/45"
                />

                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap departure and campus"
                  className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white/80 transition-colors hover:border-forest/50 hover:text-forest"
                >
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <LocationAutocomplete
                  label="Destination campus"
                  ariaLabel="Destination campus"
                  hideLabel
                  dropdownDirection="up"
                  placeholder="Campus (e.g. USTHB, Alger)"
                  value={destination}
                  onChange={setDestination}
                  inputClassName="h-11 rounded-[14px] border-white/10 bg-black/75 text-sm text-white placeholder:text-white/45"
                />

                <div className="relative flex items-center">
                  <Calendar
                    className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/45"
                    aria-hidden="true"
                  />
                  <input
                    type="date"
                    aria-label="Travel date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-11 w-full rounded-[14px] border border-white/10 bg-black/75 pl-10 pr-3 text-sm text-white [color-scheme:dark] focus:border-forest focus:outline-none"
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
          </div>
        </div>
      </section>

      {/* DIARCARE KINETIC DOUBLE MARQUEE STRIP */}
      <section className="relative overflow-hidden border-y border-border bg-ivory py-12 sm:py-16">
        <div className="space-y-3 overflow-hidden select-none">
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE_SOLID, ...MARQUEE_SOLID].map((item, idx) => (
              <span
                key={`solid-${idx}`}
                className="font-display inline-flex items-center gap-8 text-3xl font-extrabold uppercase tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-6xl"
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
                className="font-display text-display-outline inline-flex items-center gap-8 text-3xl font-extrabold uppercase tracking-[-0.03em] sm:text-5xl lg:text-6xl"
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
            to="/publish"
            className="btn-press inline-flex items-center gap-3 rounded-full border border-border bg-surface/95 py-2 pl-2.5 pr-5 text-sm font-semibold text-charcoal shadow-window transition-all duration-150 hover:border-campus/50"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-onforest">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            Publish a campus ride
          </Link>
        </div>
      </section>

      {/* 4-CARD NUMBERED BENTO GRID (DIARCARE ARCHITECTURE) */}
      <section id="steps" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              HOW IT WORKS
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold uppercase tracking-[-0.03em] text-charcoal sm:text-4xl lg:text-[2.75rem]">
              EVERYTHING, ON ROUTE.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            Structured campus coordination from morning pickup to return trip—zero clutter.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {BENTO_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.num}
                className="group flex min-h-[285px] flex-col justify-between rounded-[22px] border border-border bg-surface p-6 transition-colors duration-150 hover:border-campus/35"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-elevated text-charcoal">
                    <Icon className="h-4 w-4 text-campus" aria-hidden="true" />
                  </div>
                  <span className="font-display select-none text-[3.5rem] font-extrabold leading-[0.85] tracking-[-0.04em] text-charcoal/[0.07]">
                    {step.num}
                  </span>
                </div>

                <div className="my-6">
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

      {/* LIVE DEPARTURES BOARD */}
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
