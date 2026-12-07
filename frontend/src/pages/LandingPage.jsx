import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowRight,
  Clock,
  Compass,
  Gauge,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { api } from "../lib/api";
import { formatDzd } from "../lib/format";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RideCard } from "../components/RideCard";
import Scroll3DScene from "../components/Scroll3DScene";
import WindowFrame from "../components/WindowFrame";

const POPULAR_CORRIDORS = [
  { label: "Rouiba → USTHB", dep: "Rouiba", dst: "USTHB — Bab Ezzouar" },
  { label: "El Kseur → Béjaïa", dep: "El Kseur", dst: "Université de Béjaïa (Amizour)" },
  { label: "Boufarik → Blida", dep: "Boufarik", dst: "Université Blida 1 (Soumaa)" },
];

const JOURNEY_CHAPTERS = [
  {
    id: "chapter-1",
    title: "Departures rooted in your municipality",
    description:
      "Student drivers publish morning pickups straight from hometown squares—Rouiba, El Kseur, Boufarik—snapped to exact coordinates.",
    Icon: MapPin,
  },
  {
    id: "chapter-2",
    title: "Real road geometry & fuel-smart pricing",
    description:
      "Every corridor maps onto live OSRM highway polylines so drivers get transparent DZD fuel-share benchmarks before setting fares.",
    Icon: Gauge,
  },
  {
    id: "chapter-3",
    title: "Built-in two-hour schedule protection",
    description:
      "Drivers cannot publish overlapping rides inside a two-hour departure buffer—keeping every daily timetable realistic.",
    Icon: Clock,
  },
  {
    id: "chapter-4",
    title: "Transparent comfort upgrades",
    description:
      "Passengers preview exact DZD breakdowns upfront—including an optional +25% Front Seat Comfort upgrade calculated by the server.",
    Icon: SlidersHorizontal,
  },
  {
    id: "chapter-5",
    title: "Atomic seat lock to the lecture hall",
    description:
      "When a driver accepts, database row locking reserves your seat and locks your exact DZD fare snapshot atomically.",
    Icon: ShieldCheck,
  },
];

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export function LandingPage() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const scrollStageRef = useRef(null);

  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [seats, setSeats] = useState("1");

  const [scrollProgress, setScrollProgress] = useState(0.05);
  const [simSeats, setSimSeats] = useState(1);
  const [simComfort, setSimComfort] = useState(true);

  const [sampleRides, setSampleRides] = useState([]);
  const [loadingSamples, setLoadingSamples] = useState(true);
  const [sampleError, setSampleError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .searchRides({ limit: 3, page: 1 })
      .then((res) => {
        if (active) setSampleRides(res.items || []);
      })
      .catch((err) => {
        if (active) setSampleError(err.message || "Could not load sample rides.");
      })
      .finally(() => {
        if (active) setLoadingSamples(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return undefined;

    let ticking = false;
    const measureScroll = () => {
      ticking = false;
      const stage = scrollStageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const totalScrollable = Math.max(rect.height - window.innerHeight * 0.88, 600);
      const raw = -rect.top / totalScrollable;
      const clamped = Math.max(0.04, Math.min(0.97, raw));
      setScrollProgress(clamped);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(measureScroll);
      }
    };

    measureScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (departure.trim()) qs.set("departure", departure.trim());
    if (destination.trim()) qs.set("destination", destination.trim());
    if (date) qs.set("date", date);
    if (seats) qs.set("seats", seats);
    navigate(`/explore${qs.toString() ? `?${qs.toString()}` : ""}`);
  };

  const handleSwapEndpoints = () => {
    const prevDep = departure;
    setDeparture(destination);
    setDestination(prevDep);
  };

  const activeChapterIdx = Math.min(
    JOURNEY_CHAPTERS.length - 1,
    Math.floor(scrollProgress * JOURNEY_CHAPTERS.length)
  );

  const simBaseUnit = 160;
  const simBaseTotal = simBaseUnit * simSeats;
  const simComfortCost = simComfort ? Math.round(simBaseUnit * 0.25) : 0;
  const simTotal = simBaseTotal + simComfortCost;

  return (
    <div>
      {/* =====================================================================
          FULL-SCREEN 3D BLENDER SCROLL STAGE (100% viewport width, zero HUD clutter)
         ===================================================================== */}
      <section ref={scrollStageRef} className="relative border-b border-border bg-ivory">
        {isDesktop && (
          <div className="sticky top-16 z-0 h-[calc(100vh-4rem)] min-h-[520px] w-full overflow-hidden">
            <Scroll3DScene scrollProgress={scrollProgress} className="h-full w-full" />
            {/* Soft readability gradient on left side only */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-ivory via-ivory/90 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ivory/80 to-transparent"
              aria-hidden="true"
            />
          </div>
        )}

        {/* Foreground Content Overlay */}
        <div className={isDesktop ? "relative z-10 -mt-[calc(100vh-4rem)]" : "relative z-10"}>
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 lg:min-h-[calc(100vh-4.5rem)] lg:pb-12 lg:pt-8 xl:pt-14">
            <div className="max-w-xl space-y-5 sm:space-y-6">
              <h1 className="font-heading text-[2.15rem] font-extrabold leading-[1.04] tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-6xl">
                From hometown square to{" "}
                <span className="font-serif text-[1.12em] font-normal italic text-forest dark:text-campus">
                  campus gate.
                </span>
              </h1>

              <p className="text-base leading-relaxed text-muted sm:text-lg">
                CoVoitCampus pairs students heading to the same university hub with OSRM road
                distance benchmarks, clear DZD cost-sharing, and transaction-locked seats.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/explore"
                  className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white shadow-window hover:bg-forest-hover"
                >
                  Explore open rides
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/publish"
                  className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-full border border-border bg-surface/85 px-6 py-2.5 text-sm font-semibold text-charcoal backdrop-blur-md hover:bg-elevated"
                >
                  Offer empty seats
                </Link>
              </div>
            </div>

            {/* Mobile & Tablet Full-Width 3D Canvas (clean, zero clutter overlays) */}
            {!isDesktop && (
              <div className="mt-7 overflow-hidden rounded-tl-[26px] rounded-tr-[6px] rounded-br-[26px] rounded-bl-[6px] border border-border shadow-window">
                <Scroll3DScene
                  scrollProgress={scrollProgress}
                  compact
                  className="h-60 w-full sm:h-72"
                />
              </div>
            )}

            {/* Clean Capsule Search Bar */}
            <div className="mt-7 lg:mt-8 xl:mt-12">
              <WindowFrame variant="glass" shape="capsule" bodyClassName="p-4 sm:p-5">
                <form
                  onSubmit={handleSearchSubmit}
                  className="grid gap-3.5 sm:grid-cols-12 sm:items-end"
                >
                  <div className="min-w-0 sm:col-span-5 xl:col-span-3">
                    <LocationAutocomplete
                      label="Departure town"
                      value={departure}
                      onChange={setDeparture}
                      placeholder="e.g. Rouiba, El Kseur"
                    />
                  </div>

                  <div className="flex items-end justify-center sm:col-span-2 xl:col-span-1">
                    <button
                      type="button"
                      onClick={handleSwapEndpoints}
                      aria-label="Swap departure and destination"
                      title="Swap departure and destination"
                      className="btn-press inline-flex h-[44px] w-full items-center justify-center rounded-control border border-border bg-elevated/70 text-campus hover:border-campus/50 hover:bg-elevated xl:w-11 xl:rounded-full"
                    >
                      <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="min-w-0 sm:col-span-5 xl:col-span-3">
                    <LocationAutocomplete
                      label="Destination campus"
                      value={destination}
                      onChange={setDestination}
                      placeholder="e.g. USTHB — Bab Ezzouar"
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-5 xl:col-span-2">
                    <label htmlFor="hero-date" className="block text-sm font-medium text-charcoal">
                      Travel date
                    </label>
                    <input
                      id="hero-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full min-w-0 rounded-control border border-border bg-surface/90 px-3 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-3 xl:col-span-1">
                    <label htmlFor="hero-seats" className="block text-sm font-medium text-charcoal">
                      Seats
                    </label>
                    <select
                      id="hero-seats"
                      value={seats}
                      onChange={(e) => setSeats(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full min-w-0 rounded-control border border-border bg-surface/90 px-2.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0 sm:col-span-4 xl:col-span-2">
                    <button
                      type="submit"
                      className="btn-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-hover"
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      <span>Find rides</span>
                    </button>
                  </div>
                </form>

                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                  <span className="text-xs font-medium text-muted">Popular routes:</span>
                  {POPULAR_CORRIDORS.map((corridor) => (
                    <button
                      key={corridor.label}
                      type="button"
                      onClick={() => {
                        setDeparture(corridor.dep);
                        setDestination(corridor.dst);
                      }}
                      className="btn-press inline-flex min-h-[30px] items-center rounded-full border border-border bg-elevated/60 px-3 text-xs font-medium text-charcoal hover:border-campus/50 hover:bg-sage/60"
                    >
                      {corridor.label}
                    </button>
                  ))}
                </div>
              </WindowFrame>
            </div>
          </div>

          {/* Spacious 5-Chapter Scroll Journey floating lightly along left rail */}
          <div id="journey" className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:pb-36">
            <div className="max-w-md space-y-6 lg:space-y-[32vh]">
              <div className="window-glass px-6 py-5 sm:px-7">
                <h2 className="font-heading text-2xl font-extrabold tracking-tight text-charcoal sm:text-3xl">
                  Follow the{" "}
                  <span className="font-serif text-[1.12em] font-normal italic text-forest dark:text-campus">
                    route
                  </span>{" "}
                  mile by mile
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Scroll to drive across the bridge from town pickup straight into campus.
                </p>
              </div>

              {JOURNEY_CHAPTERS.map((chapter, idx) => {
                const Icon = chapter.Icon;
                const isActive = idx === activeChapterIdx;
                return (
                  <WindowFrame
                    key={chapter.id}
                    variant="glass"
                    shape="asymmetric"
                    interactive
                    className={`transition-all duration-300 ${
                      isActive ? "border-campus ring-1 ring-campus/40" : "opacity-85"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-tl-[14px] rounded-br-[14px] rounded-tr-[4px] rounded-bl-[4px] border transition-colors ${
                          isActive
                            ? "border-campus/60 bg-sage text-forest dark:text-campus"
                            : "border-border bg-elevated text-muted"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-heading text-lg font-bold leading-snug text-charcoal">
                          {chapter.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">
                          {chapter.description}
                        </p>
                        {idx === 4 && (
                          <Link
                            to="/explore"
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-campus hover:underline"
                          >
                            Browse available seats
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </WindowFrame>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          COST & SEAT ARCHITECTURE BENTO
         ===================================================================== */}
      <section className="bg-architectural-grid border-b border-border py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
              Clear math for{" "}
              <span className="font-serif text-[1.12em] font-normal italic text-forest dark:text-campus">
                every
              </span>{" "}
              seat
            </h2>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <WindowFrame interactive>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-heading text-xl font-bold text-charcoal">
                      Simulate Seat &amp; Comfort Total
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">
                      Example 160 DZD base route (Rouiba → USTHB)
                    </p>
                  </div>
                  <p className="font-mono text-3xl font-semibold text-forest dark:text-campus">
                    {formatDzd(simTotal)}
                  </p>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-panel border border-border bg-elevated/60 p-3.5">
                    <span className="text-xs font-semibold text-muted">Seats reserved</span>
                    <div className="mt-2.5 flex gap-2">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSimSeats(n)}
                          className={`btn-press flex-1 rounded-full py-2 font-mono text-xs font-bold ${
                            simSeats === n
                              ? "bg-forest text-white"
                              : "border border-border bg-surface text-charcoal hover:bg-elevated"
                          }`}
                        >
                          {n}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSimComfort((v) => !v)}
                    className={`btn-press flex flex-col justify-between rounded-panel border p-3.5 text-left transition-colors ${
                      simComfort
                        ? "border-campus/60 bg-sage/80"
                        : "border-border bg-elevated/60 hover:bg-elevated"
                    }`}
                  >
                    <span className="flex items-center justify-between text-xs font-semibold text-muted">
                      <span>Front Seat (+25%)</span>
                      <span className="text-campus">{simComfort ? "ON" : "OFF"}</span>
                    </span>
                    <span className="mt-2 font-mono text-base font-bold text-charcoal">
                      +{formatDzd(simComfortCost)}
                    </span>
                  </button>
                </div>
              </WindowFrame>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-6">
              <WindowFrame interactive>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-tl-[14px] rounded-br-[14px] bg-sage text-forest dark:text-campus">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3.5 font-heading text-lg font-bold text-charcoal">
                  2-Hour Buffer Enforcement
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Drivers cannot double-publish overlapping trips inside a 2-hour window—preserving
                  form inputs cleanly when conflicts occur.
                </p>
              </WindowFrame>

              <WindowFrame interactive>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-tl-[14px] rounded-br-[14px] bg-amberbrand-soft text-amberbrand">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3.5 font-heading text-lg font-bold text-charcoal">
                  OpenStreetMap + OSRM
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Algerian municipalities &amp; university hubs snap directly to road polylines with
                  instant fuel guidance in DZD.
                </p>
              </WindowFrame>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACTIVE DEPARTURES FROM NEON POSTGRESQL
         ===================================================================== */}
      <section id="live-rides" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
                Active campus{" "}
                <span className="font-serif text-[1.12em] font-normal italic text-forest dark:text-campus">
                  departures
                </span>
              </h2>
              <p className="mt-1 text-sm text-muted">
                Upcoming sample university routes served live from Neon PostgreSQL.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-campus hover:underline"
            >
              Browse all rides
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 space-y-4">
            {loadingSamples ? (
              <div className="space-y-4" aria-busy="true">
                {[1, 2].map((n) => (
                  <div key={n} className="window-shell h-32 animate-pulse" />
                ))}
              </div>
            ) : sampleError ? (
              <WindowFrame>
                <p className="font-medium text-charcoal">
                  Could not preview live sample rides right now
                </p>
                <p className="mt-1 text-sm text-muted">{sampleError}</p>
              </WindowFrame>
            ) : sampleRides.length === 0 ? (
              <WindowFrame>
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 h-5 w-5 text-campus" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-charcoal">No upcoming rides are listed yet</p>
                      <p className="mt-0.5 text-sm text-muted">
                        Publish the first student commute or run the demo seed script.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/publish"
                    className="btn-press inline-flex min-h-[44px] items-center rounded-full bg-forest px-5 text-sm font-semibold text-white"
                  >
                    Publish a ride
                  </Link>
                </div>
              </WindowFrame>
            ) : (
              sampleRides.map((ride) => <RideCard key={ride.id} ride={ride} />)
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
