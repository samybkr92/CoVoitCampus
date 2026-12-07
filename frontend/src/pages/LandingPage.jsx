import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftRight, ArrowRight, Search, Users } from "lucide-react";
import { api } from "../lib/api";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RideCard } from "../components/RideCard";
import Scroll3DScene from "../components/Scroll3DScene";
import WindowFrame from "../components/WindowFrame";

const SKY_STAGES = [
  { label: "Morning · Departure", range: [0, 0.34] },
  { label: "Sunset · On the road", range: [0.34, 0.68] },
  { label: "Night · Campus arrival", range: [0.68, 1.01] },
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

  const [scrollProgress, setScrollProgress] = useState(0.04);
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
        if (active) setSampleError(err.message || "Could not load upcoming rides.");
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
      const totalScrollable = Math.max(rect.height - window.innerHeight * 0.85, 480);
      const raw = -rect.top / totalScrollable;
      setScrollProgress(Math.max(0.04, Math.min(0.98, raw)));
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
    navigate(`/explore${qs.toString() ? `?${qs.toString()}` : ""}`);
  };

  const handleSwapEndpoints = () => {
    const prev = departure;
    setDeparture(destination);
    setDestination(prev);
  };

  const activeStage =
    SKY_STAGES.find((s) => scrollProgress >= s.range[0] && scrollProgress < s.range[1]) ||
    SKY_STAGES[SKY_STAGES.length - 1];

  return (
    <div className="bg-ivory">
      {/* =====================================================================
          CLEAN FULL-SCREEN 3D STAGE & CENTRALIZED HERO
         ===================================================================== */}
      <section
        id="journey"
        ref={scrollStageRef}
        className="relative border-b border-border/70 bg-ivory"
      >
        {isDesktop && (
          <div className="sticky top-16 z-0 h-[calc(100vh-4rem)] min-h-[540px] w-full overflow-hidden">
            <Scroll3DScene scrollProgress={scrollProgress} className="h-full w-full" />
            {/* Smooth pure-black vertical vignette for crisp centered legibility */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ivory/85 via-ivory/25 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ivory via-ivory/65 to-transparent"
              aria-hidden="true"
            />
          </div>
        )}

        <div className={isDesktop ? "relative z-10 -mt-[calc(100vh-4rem)]" : "relative z-10"}>
          <div className="mx-auto flex max-w-5xl flex-col items-center px-4 pb-8 pt-6 text-center sm:px-6 lg:min-h-[calc(100vh-4rem)] lg:justify-between lg:pb-10 lg:pt-6">
            {/* Centralized Headline & Actions */}
            <div className="mx-auto max-w-3xl space-y-3 rounded-3xl px-4 py-1.5 [text-shadow:0_2px_20px_rgba(0,0,0,0.85)]">
              <h1 className="font-heading text-[2.2rem] font-extrabold leading-[1.06] tracking-[-0.015em] text-charcoal sm:text-5xl lg:text-[3.35rem]">
                Share the road to{" "}
                <span className="font-serif text-[1.12em] font-normal italic text-campus">
                  campus.
                </span>
              </h1>

              <p className="mx-auto max-w-lg text-sm leading-relaxed text-charcoal/85 sm:text-base">
                Simple inter-municipality carpooling connecting students heading to the same
                university.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-0.5">
                <Link
                  to="/explore"
                  className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-onforest shadow-window hover:bg-forest-hover"
                >
                  Explore rides
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/publish"
                  className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-full border border-border bg-surface/80 px-6 py-2.5 text-sm font-semibold text-charcoal backdrop-blur-md hover:border-campus/50 hover:bg-elevated"
                >
                  Offer seats
                </Link>
              </div>
            </div>

            {/* Mobile & Tablet 3D Preview */}
            {!isDesktop && (
              <div className="mt-7 w-full overflow-hidden rounded-[22px] border border-border shadow-window">
                <Scroll3DScene
                  scrollProgress={scrollProgress}
                  compact
                  className="h-64 w-full sm:h-80"
                />
              </div>
            )}

            {/* Centralized Clean Search Bar */}
            <div className="mt-6 w-full max-w-4xl text-left lg:mt-6">
              <WindowFrame variant="glass" shape="capsule" bodyClassName="p-4 sm:p-5">
                <form
                  onSubmit={handleSearchSubmit}
                  className="grid gap-3.5 sm:grid-cols-12 sm:items-end"
                >
                  <div className="min-w-0 sm:col-span-5 xl:col-span-4">
                    <LocationAutocomplete
                      label="Departure"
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
                      label="Campus"
                      value={destination}
                      onChange={setDestination}
                      placeholder="e.g. USTHB — Bab Ezzouar"
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-7 xl:col-span-2">
                    <label htmlFor="hero-date" className="block text-sm font-medium text-charcoal">
                      Date
                    </label>
                    <input
                      id="hero-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full min-w-0 rounded-control border border-border bg-surface/90 px-3 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-5 xl:col-span-2">
                    <button
                      type="submit"
                      className="btn-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-forest px-5 text-sm font-semibold text-onforest hover:bg-forest-hover"
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      <span>Find rides</span>
                    </button>
                  </div>
                </form>
              </WindowFrame>
            </div>
          </div>

          {/* Spacious desktop scroll runway showing Day -> Sunset -> Night transitions cleanly */}
          {isDesktop && (
            <div className="pointer-events-none flex h-[125vh] items-end justify-center pb-10">
              <p className="rounded-full border border-border/80 bg-surface/75 px-4 py-1.5 font-mono text-xs tracking-wide text-campus backdrop-blur-md">
                {activeStage.label}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          UPCOMING RIDES (SIMPLE & CLEAN)
         ===================================================================== */}
      <section id="live-rides" className="py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
              Upcoming{" "}
              <span className="font-serif text-[1.12em] font-normal italic text-campus">rides</span>
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              Open seats currently shared by students across Algerian campuses.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            {loadingSamples ? (
              <div className="space-y-4" aria-busy="true">
                {[1, 2].map((n) => (
                  <div key={n} className="window-shell h-32 animate-pulse" />
                ))}
              </div>
            ) : sampleError ? (
              <WindowFrame>
                <p className="font-medium text-charcoal">Could not load rides right now</p>
                <p className="mt-1 text-sm text-muted">{sampleError}</p>
              </WindowFrame>
            ) : sampleRides.length === 0 ? (
              <WindowFrame>
                <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-campus" aria-hidden="true" />
                    <p className="font-medium text-charcoal">No upcoming rides listed yet.</p>
                  </div>
                  <Link
                    to="/publish"
                    className="btn-press inline-flex min-h-[44px] items-center rounded-full bg-forest px-5 text-sm font-semibold text-onforest hover:bg-forest-hover"
                  >
                    Publish a ride
                  </Link>
                </div>
              </WindowFrame>
            ) : (
              sampleRides.map((ride) => <RideCard key={ride.id} ride={ride} />)
            )}
          </div>

          <div className="mt-8 text-center">
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-campus hover:underline"
            >
              Browse all open rides
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
