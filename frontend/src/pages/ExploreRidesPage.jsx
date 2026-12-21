import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpDown,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { RideCard } from "../components/RideCard";
import WindowFrame from "../components/WindowFrame";
import { useI18n } from "../i18n/I18nContext";

export function ExploreRidesPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const [departure, setDeparture] = useState(searchParams.get("departure") || "");
  const [destination, setDestination] = useState(searchParams.get("destination") || "");
  const [date, setDate] = useState(searchParams.get("date") || "");
  const [seats, setSeats] = useState(searchParams.get("seats") || "1");
  const [timeFrom, setTimeFrom] = useState(searchParams.get("time_from") || "");
  const [timeTo, setTimeTo] = useState(searchParams.get("time_to") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");
  const [comfortOnly, setComfortOnly] = useState(searchParams.get("comfort_only") === "true");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1"));
  const [sortBy, setSortBy] = useState("earliest");

  useEffect(() => {
    setDeparture(searchParams.get("departure") || "");
    setDestination(searchParams.get("destination") || "");
    setDate(searchParams.get("date") || "");
    setSeats(searchParams.get("seats") || "1");
    setTimeFrom(searchParams.get("time_from") || "");
    setTimeTo(searchParams.get("time_to") || "");
    setMaxPrice(searchParams.get("max_price") || "");
    setComfortOnly(searchParams.get("comfort_only") === "true");
    setPage(Number(searchParams.get("page") || "1"));
  }, [searchParams]);

  const [filtersOpen, setFiltersOpen] = useState(() =>
    Boolean(
      searchParams.get("departure") ||
      searchParams.get("destination") ||
      searchParams.get("time_from") ||
      searchParams.get("time_to")
    )
  );
  const [rides, setRides] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const activeFilters = useMemo(() => {
    const items = [];
    if (departure.trim()) items.push({ key: "departure", label: `From: ${departure.trim()}` });
    if (destination.trim()) items.push({ key: "destination", label: `To: ${destination.trim()}` });
    if (date) items.push({ key: "date", label: `Date: ${date}` });
    if (Number(seats) > 1) items.push({ key: "seats", label: `${seats}+ seats` });
    if (timeFrom) items.push({ key: "time_from", label: `After ${timeFrom}` });
    if (timeTo) items.push({ key: "time_to", label: `Before ${timeTo}` });
    if (maxPrice) items.push({ key: "max_price", label: `Max ${maxPrice} DZD` });
    if (comfortOnly) items.push({ key: "comfort_only", label: t("Front Seat Comfort") });
    return items;
  }, [departure, destination, date, seats, timeFrom, timeTo, maxPrice, comfortOnly, t]);

  const fetchRides = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      try {
        const res = await api.searchRides({
          departure: departure.trim() || undefined,
          destination: destination.trim() || undefined,
          date: date || undefined,
          seats: seats || 1,
          time_from: timeFrom || undefined,
          time_to: timeTo || undefined,
          max_price: maxPrice || undefined,
          comfort_only: comfortOnly || undefined,
          page,
          limit: 10,
        });
        setRides(res.items || []);
        setMeta(res.meta || { total: 0, page: 1, limit: 10, pages: 1 });
      } catch (err) {
        setError(err.message || t("Unable to load rides."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [departure, destination, date, seats, timeFrom, timeTo, maxPrice, comfortOnly, page, t]
  );

  useEffect(() => {
    fetchRides();
  }, [fetchRides]);

  const sortedRides = useMemo(() => {
    const copy = [...rides];
    if (sortBy === "price_asc") {
      copy.sort((a, b) => Number(a.base_fare_dzd) - Number(b.base_fare_dzd));
    } else if (sortBy === "seats_desc") {
      copy.sort((a, b) => Number(b.available_seats) - Number(a.available_seats));
    } else {
      copy.sort((a, b) => new Date(a.departure_at) - new Date(b.departure_at));
    }
    return copy;
  }, [rides, sortBy]);

  const syncUrlParams = (overrides = {}) => {
    const next = {
      departure,
      destination,
      date,
      seats,
      time_from: timeFrom,
      time_to: timeTo,
      max_price: maxPrice,
      comfort_only: comfortOnly ? "true" : "",
      page: "1",
      ...overrides,
    };
    const qs = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && !(k === "seats" && v === "1") && !(k === "page" && v === "1")) {
        qs.set(k, String(v));
      }
    });
    setSearchParams(qs);
  };

  const handleApply = (e) => {
    e.preventDefault();
    setPage(1);
    syncUrlParams({ page: "1" });
  };

  const handleReset = () => {
    setDeparture("");
    setDestination("");
    setDate("");
    setSeats("1");
    setTimeFrom("");
    setTimeTo("");
    setMaxPrice("");
    setComfortOnly(false);
    setPage(1);
    setSearchParams(new URLSearchParams());
  };

  const toggleQuickComfort = () => {
    const next = !comfortOnly;
    setComfortOnly(next);
    setPage(1);
    syncUrlParams({ comfort_only: next ? "true" : "", page: "1" });
  };

  const toggleUnder200 = () => {
    const next = maxPrice === "200" ? "" : "200";
    setMaxPrice(next);
    setPage(1);
    syncUrlParams({ max_price: next, page: "1" });
  };

  const clearSingleFilter = (key) => {
    const updates = { page: "1" };
    if (key === "departure") {
      setDeparture("");
      updates.departure = "";
    } else if (key === "destination") {
      setDestination("");
      updates.destination = "";
    } else if (key === "date") {
      setDate("");
      updates.date = "";
    } else if (key === "seats") {
      setSeats("1");
      updates.seats = "1";
    } else if (key === "time_from") {
      setTimeFrom("");
      updates.time_from = "";
    } else if (key === "time_to") {
      setTimeTo("");
      updates.time_to = "";
    } else if (key === "max_price") {
      setMaxPrice("");
      updates.max_price = "";
    } else if (key === "comfort_only") {
      setComfortOnly(false);
      updates.comfort_only = "";
    }
    setPage(1);
    syncUrlParams(updates);
  };

  const inputCls =
    "mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F8C2D6]/60 [color-scheme:dark]";

  return (
    <div className="min-h-full">
      <div className="mx-auto max-w-6xl px-6 py-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#F8C2D6]">
              {t("Live Campus Directory")}
            </p>
            <h1 className="font-wide mt-1 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
              {t("Explore *campus* rides")
                .split("*")
                .map((part, i) =>
                  i === 1 ? (
                    <span key={i} className="text-[#F8C2D6]">
                      {part}
                    </span>
                  ) : (
                    part
                  )
                )}
            </h1>
            <p className="mt-1 text-sm text-white/45">
              {t(
                "Compare student carpools by municipality, campus hub, departure window, and DZD fare."
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/publish"
              className="btn-press inline-flex min-h-[40px] items-center rounded-full bg-[#F8C2D6] px-5 text-xs font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB]"
            >
              {t("Offer a ride")}
            </Link>
          </div>
        </div>

        {/* Fast Quick-Filter Pills + Sort Bar */}
        <div className="window-shell mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className={`btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                filtersOpen
                  ? "bg-[#F8C2D6] text-[#0B0B0B]"
                  : "bg-white/[0.05] text-white/80 ring-1 ring-white/[0.08] hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{filtersOpen ? t("Hide filters") : t("Route & time filters")}</span>
              {activeFilters.length > 0 && (
                <span className="ml-0.5 rounded-full bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                  {activeFilters.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleQuickComfort}
              className={`btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                comfortOnly
                  ? "bg-[#F8C2D6] font-semibold text-[#0B0B0B]"
                  : "bg-white/[0.04] text-white/80 ring-1 ring-white/[0.08] hover:text-white"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Front Comfort")}
            </button>

            <button
              type="button"
              onClick={toggleUnder200}
              className={`btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 font-mono text-xs font-medium transition-colors ${
                maxPrice === "200"
                  ? "bg-[#F8C2D6] font-semibold text-[#0B0B0B]"
                  : "bg-white/[0.04] text-white/80 ring-1 ring-white/[0.08] hover:text-white"
              }`}
            >
              <Filter className="h-3 w-3" aria-hidden="true" />
              {t("≤ 200 DZD")}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-white/50">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
              <select
                aria-label={t("Sort rides")}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-[36px] rounded-full bg-[#090909] px-3 text-xs font-medium text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F8C2D6]/60"
              >
                <option value="earliest">{t("Earliest departure")}</option>
                <option value="price_asc">{t("Lowest fare (DZD)")}</option>
                <option value="seats_desc">{t("Most seats available")}</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => fetchRides({ silent: true })}
              disabled={refreshing || loading}
              className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/[0.04] px-3 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/[0.08] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{refreshing ? "Refreshing…" : t("Refresh")}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Corridor Filter Drawer */}
        {filtersOpen && (
          <div className="mt-4">
            <WindowFrame title={t("Corridor Filters")} subtitle={t("Refine route & schedule")}>
              <form onSubmit={handleApply} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <LocationAutocomplete
                    label={t("Departure")}
                    value={departure}
                    onChange={setDeparture}
                    placeholder={t("Municipality or town")}
                  />
                  <LocationAutocomplete
                    label={t("Destination campus")}
                    value={destination}
                    onChange={setDestination}
                    placeholder={t("University or campus")}
                  />
                  <div>
                    <label
                      htmlFor="filter-date"
                      className="block text-sm font-medium text-charcoal"
                    >
                      {t("Travel date")}
                    </label>
                    <input
                      id="filter-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="filter-seats"
                      className="block text-sm font-medium text-charcoal"
                    >
                      {t("Minimum seats")}
                    </label>
                    <select
                      id="filter-seats"
                      value={seats}
                      onChange={(e) => setSeats(e.target.value)}
                      className={inputCls}
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} {t("seat")}
                          {n > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label
                      htmlFor="filter-time-from"
                      className="block text-sm font-medium text-charcoal"
                    >
                      {t("Earliest departure")}
                    </label>
                    <input
                      id="filter-time-from"
                      type="time"
                      value={timeFrom}
                      onChange={(e) => setTimeFrom(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="filter-time-to"
                      className="block text-sm font-medium text-charcoal"
                    >
                      {t("Latest departure")}
                    </label>
                    <input
                      id="filter-time-to"
                      type="time"
                      value={timeTo}
                      onChange={(e) => setTimeTo(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="filter-max-price"
                      className="block text-sm font-medium text-charcoal"
                    >
                      {t("Max base fare (DZD)")}
                    </label>
                    <input
                      id="filter-max-price"
                      type="number"
                      min="1"
                      step="10"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder={t("e.g. 250")}
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="window-row flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-white">
                      <input
                        type="checkbox"
                        checked={comfortOnly}
                        onChange={(e) => setComfortOnly(e.target.checked)}
                        className="h-4 w-4 rounded border-white/20 accent-[#F8C2D6]"
                      />
                      {t("Front Seat Comfort offered")}
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.06] pt-4">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/[0.05] px-4 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/[0.09]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("Reset")}
                  </button>
                  <button
                    type="submit"
                    className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F8C2D6] px-5 text-xs font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB]"
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("Apply filters")}
                  </button>
                </div>
              </form>
            </WindowFrame>
          </div>
        )}

        {/* Result count + active filter pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <p className="font-mono text-sm font-medium text-charcoal">
            {loading
              ? t("Searching rides…")
              : t(meta.total === 1 ? "{count} ride found" : "{count} rides found", {
                  count: meta.total,
                })}
          </p>
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => clearSingleFilter(f.key)}
              className="inline-flex items-center gap-1 rounded-full border border-campus/30 bg-sage px-2.5 py-1 text-xs font-medium text-campus hover:bg-sage-strong"
            >
              <span>{f.label}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}
          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-campus hover:underline"
            >
              {t("Clear all")}
            </button>
          )}
        </div>

        {/* Results list */}
        <div className="mt-4 space-y-4">
          {loading ? (
            <div className="space-y-4" aria-busy="true">
              {[1, 2, 3].map((n) => (
                <div key={n} className="window-shell h-32 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-start justify-between gap-4 rounded-panel border border-danger/35 bg-danger-soft p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-charcoal">{t("Could not load rides")}</p>
                  <p className="mt-0.5 text-sm text-muted">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fetchRides()}
                className="btn-press inline-flex min-h-[42px] items-center rounded-full bg-forest px-4 text-sm font-semibold text-onforest"
              >
                {t("Try again")}
              </button>
            </div>
          ) : sortedRides.length === 0 ? (
            <div className="window-dashed p-8 text-center">
              <h2 className="font-heading text-lg font-bold text-charcoal">
                {t("No rides match your current filters")}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {t(
                  "Try clearing the travel date, expanding the time window, raising the maximum DZD fare, or searching a broader municipality name."
                )}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {activeFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-press inline-flex min-h-[44px] items-center rounded-full bg-forest px-5 text-sm font-semibold text-onforest hover:bg-forest-hover"
                  >
                    {t("Reset all filters")}
                  </button>
                )}
                <Link
                  to="/publish"
                  className="btn-press inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-5 text-sm font-semibold text-charcoal hover:bg-elevated"
                >
                  {t("Publish a ride on this route")}
                </Link>
              </div>
            </div>
          ) : (
            sortedRides.map((ride) => <RideCard key={ride.id} ride={ride} />)
          )}
        </div>

        {/* Pagination */}
        {meta.pages > 1 && (
          <nav
            aria-label={t("Pagination")}
            className="mt-6 flex items-center justify-between border-t border-border pt-4"
          >
            <p className="font-mono text-sm text-muted">
              {t("Page")} {meta.page} {t("of")} {meta.pages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const next = page - 1;
                  setPage(next);
                  syncUrlParams({ page: String(next) });
                }}
                className="btn-press min-h-[40px] rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("Previous")}
              </button>
              <button
                type="button"
                disabled={page >= meta.pages}
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  syncUrlParams({ page: String(next) });
                }}
                className="btn-press min-h-[40px] rounded-full border border-border bg-surface px-4 text-sm font-medium text-charcoal hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("Next")}
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
