import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, MapPin, Navigation } from "lucide-react";

import algeriaOutline from "../data/algeriaOutline.json";
import { useI18n } from "../i18n/I18nContext";

function proj([lon, lat]) {
  const cosMid = 0.883;
  const x = Number((295 + (lon - 1.64) * cosMid * 22.0).toFixed(1));
  const y = Number((258 - (lat - 28.04) * 24.6).toFixed(1));
  return [x, y];
}

const BORDER_PATH =
  algeriaOutline.map((pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`).join(" ") + " Z";

const EAST_WEST_AUTOROUTE_LONLAT = [
  [-1.31, 34.88],
  [-0.63, 35.69],
  [0.55, 35.93],
  [1.33, 36.17],
  [2.45, 36.59],
  [2.88, 36.5],
  [3.18, 36.71],
  [3.47, 36.76],
  [4.06, 36.7],
  [5.04, 36.75],
  [5.41, 36.19],
  [6.61, 36.36],
  [7.75, 36.9],
];

const TRANSSAHARAN_N1_LONLAT = [
  [3.05, 36.75],
  [2.88, 36.48],
  [2.86, 33.8],
  [3.67, 32.49],
  [2.52, 27.19],
  [5.52, 22.79],
];

const SPINE_PATH = EAST_WEST_AUTOROUTE_LONLAT.map(
  (pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`
).join(" ");

const SAHARA_N1_PATH = TRANSSAHARAN_N1_LONLAT.map(
  (pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`
).join(" ");

const NATIONAL_LANDMARKS = [
  { name: "Constantine · 25", coords: [6.61, 36.36], dx: 10, dy: 4, align: "start" },
  { name: "Béchar · 08", coords: [-2.22, 31.61], dx: -10, dy: 4, align: "end" },
  { name: "Ghardaïa · 47", coords: [3.67, 32.49], dx: 10, dy: 4, align: "start" },
  { name: "Tamanrasset · 11", coords: [5.52, 22.79], dx: 10, dy: 4, align: "start" },
];

const WILAYA_HUBS = [
  {
    id: "oran",
    wilaya: "Oran",
    code: "31",
    queryParam: "departure",
    searchValue: "Oran",
    coords: [-0.63, 35.69],
    zoomX: "7%",
    campus: "USTO-MB · Université Oran 1 & 2",
    corridor: "Autoroute Est-Ouest West Sector",
    typicalFare: "150 – 400 DZD",
    distance: "Western Corridor Anchor",
    summary:
      "Western metropolitan autoroute gateway linking Bir El Djir, Es Sénia, and regional inter-wilaya student departures.",
  },
  {
    id: "tipaza",
    wilaya: "Tipaza",
    code: "42",
    queryParam: "departure",
    searchValue: "Tipaza",
    coords: [2.45, 36.59],
    zoomX: "23%",
    campus: "Koléa Campus · Alger 3 Dely Ibrahim",
    corridor: "Coastal Express West · Zéralda · Chéraga",
    typicalFare: "220 – 340 DZD",
    distance: "64 km west of Algiers",
    summary:
      "Scenic coastal morning route picking up along Tipaza, Bou Ismaïl, Koléa, and Zéralda directly to western Algiers hubs.",
  },
  {
    id: "blida",
    wilaya: "Blida",
    code: "09",
    queryParam: "departure",
    searchValue: "Boufarik",
    coords: [2.88, 36.5],
    zoomX: "38%",
    campus: "Université de Blida 1 — Soumaa",
    corridor: "Autoroute Nord-Sud A1 · Boufarik · Birkhadem",
    typicalFare: "140 – 240 DZD",
    distance: "48 km south of Algiers",
    summary:
      "Direct Mitidja valley express corridor across Soumaa, Boufarik, and Birtouta serving engineering & medical campuses.",
  },
  {
    id: "alger",
    wilaya: "Alger",
    code: "16",
    queryParam: "destination",
    searchValue: "USTHB",
    coords: [3.18, 36.71],
    zoomX: "53%",
    campus: "USTHB Bab Ezzouar · Alger 1 & 3",
    corridor: "Autoroute Est-Ouest Hub · A1 / Rocade Sud",
    typicalFare: "120 – 320 DZD",
    distance: "Central interchange",
    summary:
      "Primary student convergence node uniting eastern, central, and western commuter lines into Bab Ezzouar, Ben Aknoun, and Dely Ibrahim.",
  },
  {
    id: "boumerdes",
    wilaya: "Boumerdès",
    code: "35",
    queryParam: "departure",
    searchValue: "Boumerdès",
    coords: [3.47, 36.76],
    zoomX: "68%",
    campus: "Université M'Hamed Bougara (UMBB)",
    corridor: "RN5 / Autoroute Est · Boudouaou · Rouiba",
    typicalFare: "140 – 220 DZD",
    distance: "45 km east of Algiers",
    summary:
      "High-frequency morning corridor linking Boumerdès Centre, Corso, and Boudouaou straight toward USTHB & central Algiers gates.",
  },
  {
    id: "tizi",
    wilaya: "Tizi Ouzou",
    code: "15",
    queryParam: "departure",
    searchValue: "Tizi Ouzou",
    coords: [4.06, 36.7],
    zoomX: "81%",
    campus: "Université Mouloud Mammeri — Hasnaoua",
    corridor: "RN12 · Draâ Ben Khedda · Boumerdès",
    typicalFare: "280 – 450 DZD",
    distance: "102 km east of Algiers",
    summary:
      "Inter-wilaya Kabylie commuter link connecting Hasnaoua, Draâ Ben Khedda, and Azazga across the eastern expressway.",
  },
  {
    id: "bejaia",
    wilaya: "Béjaïa",
    code: "06",
    queryParam: "destination",
    searchValue: "Béjaïa",
    coords: [5.04, 36.75],
    zoomX: "93%",
    campus: "Campus Targa Ouzemmour & Amizour",
    corridor: "Pénétrante Autoroutière Ahnif · El Kseur · Akbou",
    typicalFare: "180 – 380 DZD",
    distance: "Soummam Valley Axis",
    summary:
      "Active valley student network bridging Akbou, Sidi Aïch, and El Kseur directly onto Amizour and Targa Ouzemmour campuses.",
  },
];

export function AlgeriaCorridorMap() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState("alger");
  const activeHub = WILAYA_HUBS.find((h) => h.id === selectedId) || WILAYA_HUBS[3];
  const [activeX, activeY] = proj(activeHub.coords);

  return (
    <section id="algeria-map" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#F8C2D6]">
            {t("CORRIDORS · ALGÉRIE")}
          </p>
          <h2 className="font-wide mt-2 text-3xl font-semibold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-5xl lg:text-[3.25rem]">
            {t("ACROSS ALGERIA.")}
          </h2>
        </div>
        <p className="max-w-xs text-sm leading-relaxed text-white/50">
          {t(
            "Verified student routes along the 1,216 km Autoroute Est-Ouest and northern university hubs."
          )}
        </p>
      </div>

      <div className="window-shell grid gap-5 p-5 sm:p-7 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Dot-Matrix + Vector National Map of Algeria */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-black p-4 ring-1 ring-white/[0.06] sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">
              <Compass className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
              {t("National Corridor Network")}
            </span>
            <span className="rounded-full bg-[#141414] px-2.5 py-0.5 font-mono text-[10px] text-[#F8C2D6] ring-1 ring-white/[0.07]">
              {activeHub.coords[1].toFixed(2)}
              {t("° N ·")} {activeHub.coords[0].toFixed(2)}
              {t("° E")}
            </span>
          </div>

          <svg
            viewBox="0 0 600 500"
            role="img"
            aria-label={t(
              "Dot-matrix cartographic map of Algeria highlighting the Autoroute Est-Ouest"
            )}
            className="mx-auto h-auto max-h-[360px] w-full"
          >
            <defs>
              <clipPath id="algeriaTerritoryClip">
                <path d={BORDER_PATH} />
              </clipPath>
              <pattern id="algeriaDotMatrix" width="9" height="9" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1.3" fill="rgba(248, 194, 214, 0.28)" />
              </pattern>
              <radialGradient id="dzNorthFocus" cx="55%" cy="14%" r="48%">
                <stop offset="0%" stopColor="rgba(245, 182, 206, 0.22)" />
                <stop offset="55%" stopColor="rgba(245, 182, 206, 0.05)" />
                <stop offset="100%" stopColor="rgba(245, 182, 206, 0)" />
              </radialGradient>
              <linearGradient id="dzAutorouteLine" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F5B6CE" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#FCE7F3" stopOpacity="1" />
                <stop offset="100%" stopColor="#F5B6CE" stopOpacity="0.65" />
              </linearGradient>
            </defs>

            {/* Latitude / Longitude Graticule */}
            {[85, 180, 275, 370, 465].map((yPos) => (
              <line
                key={`lat-${yPos}`}
                x1="20"
                y1={yPos}
                x2="580"
                y2={yPos}
                stroke="rgba(255,255,255,0.04)"
                strokeDasharray="3 6"
              />
            ))}
            {[110, 210, 310, 410, 510].map((xPos) => (
              <line
                key={`lon-${xPos}`}
                x1={xPos}
                y1="20"
                x2={xPos}
                y2="480"
                stroke="rgba(255,255,255,0.04)"
                strokeDasharray="3 6"
              />
            ))}

            <text
              x="145"
              y="32"
              textAnchor="middle"
              fill="rgba(255,255,255,0.26)"
              fontSize="9.5"
              letterSpacing="3.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {t("MER MÉDITERRANÉE")}
            </text>

            {/* Interior Architectural Dot-Matrix Fill clipped to 139-pt Algeria Border */}
            <path d={BORDER_PATH} fill="rgba(255,255,255,0.025)" />
            <rect
              x="0"
              y="0"
              width="600"
              height="500"
              fill="url(#algeriaDotMatrix)"
              clipPath="url(#algeriaTerritoryClip)"
            />
            <path d={BORDER_PATH} fill="url(#dzNorthFocus)" />

            {/* High-Contrast Territorial Outline */}
            <path
              d={BORDER_PATH}
              fill="none"
              stroke="rgba(248, 194, 214, 0.55)"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />

            {/* Trans-Saharan RN1 Highway */}
            <path
              d={SAHARA_N1_PATH}
              fill="none"
              stroke="rgba(248, 194, 214, 0.34)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            {/* Northern Coastal Corridor Framing Window */}
            <rect
              x="218"
              y="40"
              width="226"
              height="48"
              rx="8"
              fill="rgba(245, 182, 206, 0.06)"
              stroke="rgba(248, 194, 214, 0.42)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Luminous Autoroute Est-Ouest Coast Spine */}
            <path
              d={SPINE_PATH}
              fill="none"
              stroke="rgba(245,182,206,0.28)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={SPINE_PATH}
              fill="none"
              stroke="url(#dzAutorouteLine)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* National Reference Anchors */}
            {NATIONAL_LANDMARKS.map((city) => {
              const [cx, cy] = proj(city.coords);
              return (
                <g key={city.name}>
                  <circle cx={cx} cy={cy} r="3.2" fill="rgba(248,194,214,0.7)" />
                  <text
                    x={cx + city.dx}
                    y={cy + city.dy}
                    textAnchor={city.align}
                    fill="rgba(255,255,255,0.56)"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {city.name}
                  </text>
                </g>
              );
            })}

            {/* Clickable Wilaya Nodes */}
            {WILAYA_HUBS.map((hub) => {
              const [cx, cy] = proj(hub.coords);
              const isSelected = hub.id === activeHub.id;
              return (
                <circle
                  key={`dot-${hub.id}`}
                  cx={cx}
                  cy={cy}
                  r={isSelected ? "5.6" : "3.4"}
                  fill={isSelected ? "#F5B6CE" : "#18181D"}
                  stroke="#FCE7F3"
                  strokeWidth={isSelected ? "2.2" : "1.2"}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(hub.id)}
                />
              );
            })}

            <circle
              cx={activeX}
              cy={activeY}
              r="15"
              fill="none"
              stroke="#F8C2D6"
              strokeOpacity="0.65"
              strokeWidth="1.5"
            />
            <text
              x={activeHub.id === "oran" ? activeX - 10 : activeX + 12}
              y={activeY - 12}
              textAnchor={activeHub.id === "oran" ? "end" : "start"}
              fill="#F8C2D6"
              fontSize="11.5"
              fontWeight="700"
              fontFamily="Archivo, sans-serif"
            >
              {activeHub.code} · {activeHub.wilaya}
            </text>
          </svg>

          {/* Magnified Northern Autoroute Corridor Strip */}
          <div className="window-row px-4 py-3.5">
            <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
              <span>{t("Zoom · Northern Autoroute (Oran ↔ Béjaïa)")}</span>
              <span className="text-[#F8C2D6]">{t("Select hub")}</span>
            </div>

            <div className="relative h-14">
              <div
                aria-hidden="true"
                className="absolute left-[7%] right-[7%] top-3.5 h-0.5 rounded-full bg-gradient-to-r from-forest/40 via-campus to-forest/40"
              />
              {WILAYA_HUBS.map((hub) => {
                const isSelected = hub.id === activeHub.id;
                return (
                  <button
                    key={`zoom-${hub.id}`}
                    type="button"
                    onClick={() => setSelectedId(hub.id)}
                    style={{ left: hub.zoomX }}
                    className="group absolute top-0 flex -translate-x-1/2 flex-col items-center focus:outline-none"
                  >
                    <span
                      className={`mt-1.5 flex h-4 w-4 items-center justify-center rounded-full border transition-all ${
                        isSelected
                          ? "scale-125 border-white bg-forest shadow-[0_0_12px_rgba(245,182,206,0.85)]"
                          : "border-campus/60 bg-ivory group-hover:border-white"
                      }`}
                    />
                    <span
                      className={`mt-2 whitespace-nowrap text-[10px] font-medium transition-colors ${
                        isSelected
                          ? "font-bold text-campus"
                          : "hidden text-muted group-hover:text-charcoal sm:inline"
                      }`}
                    >
                      {hub.wilaya}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Wilaya Selector Pills + Active Corridor Intelligence */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">
              {t("Select a Wilaya hub")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {WILAYA_HUBS.map((hub) => {
                const active = hub.id === activeHub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => setSelectedId(hub.id)}
                    className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-[#F8C2D6] text-[#0B0B0B]"
                        : "bg-white/[0.04] text-white/75 ring-1 ring-white/[0.08] hover:text-white"
                    }`}
                  >
                    {hub.code} · {hub.wilaya}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="window-row p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F8C2D6]">
                  {t("Wilaya")} {activeHub.code}
                </p>
                <h3 className="font-wide mt-1 text-2xl font-semibold tracking-tight text-white">
                  {activeHub.wilaya}
                </h3>
              </div>
              <span className="window-icon-badge inline-flex h-10 w-10 items-center justify-center text-[#F8C2D6]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-white/50">{t(activeHub.summary)}</p>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4 text-xs">
              <div>
                <dt className="font-mono uppercase text-white/40">{t("Primary Campuses")}</dt>
                <dd className="mt-1 font-medium text-white">{activeHub.campus}</dd>
              </div>
              <div>
                <dt className="font-mono uppercase text-white/40">{t("Typical Share")}</dt>
                <dd className="mt-1 font-mono font-semibold text-[#F8C2D6]">
                  {activeHub.typicalFare}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono uppercase text-white/40">{t("Autoroute Axis")}</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-medium text-white">
                  <Navigation className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                  {activeHub.corridor} · {t(activeHub.distance)}
                </dd>
              </div>
            </dl>
          </div>

          <Link
            to={`/explore?${activeHub.queryParam}=${encodeURIComponent(activeHub.searchValue)}`}
            className="btn-press inline-flex min-h-[46px] items-center justify-between rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] transition-all duration-150 hover:bg-[#FCE0EB]"
          >
            <span>{t("Browse {wilaya} rides", { wilaya: activeHub.wilaya })}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
