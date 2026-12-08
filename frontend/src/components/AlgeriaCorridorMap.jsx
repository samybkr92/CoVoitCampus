import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, MapPin, Navigation } from "lucide-react";

import algeriaOutline from "../data/algeriaOutline.json";

// Real aspect-corrected projection centered on Algeria (lon: -8.68..11.97, lat: 18.99..37.09)
function proj([lon, lat]) {
  const cosMid = 0.883; // cos(28 deg) maintains true geographic proportions
  const x = Number((295 + (lon - 1.64) * cosMid * 21.8).toFixed(1));
  const y = Number((262 - (lat - 28.04) * 24.4).toFixed(1));
  return [x, y];
}

const BORDER_PATH =
  algeriaOutline.map((pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`).join(" ") + " Z";

// Actual Autoroute Est-Ouest curve across Northern Algeria + Trans-Saharan N1 toward Tamanrasset
const EAST_WEST_AUTOROUTE_LONLAT = [
  [-1.31, 34.88], // Tlemcen
  [-0.63, 35.69], // Oran
  [0.55, 35.93], // Relizane
  [1.33, 36.17], // Chlef
  [2.45, 36.59], // Tipaza
  [2.88, 36.5], // Blida
  [3.18, 36.71], // Alger / USTHB
  [3.47, 36.76], // Boumerdès
  [4.06, 36.7], // Tizi Ouzou
  [5.04, 36.75], // Béjaïa
  [5.41, 36.19], // Sétif
  [6.61, 36.36], // Constantine
  [7.75, 36.9], // Annaba
];

const TRANSSAHARAN_N1_LONLAT = [
  [3.05, 36.75], // Alger
  [2.88, 36.48], // Blida
  [2.86, 33.8], // Laghouat
  [3.67, 32.49], // Ghardaia
  [2.52, 27.19], // In Salah
  [5.52, 22.79], // Tamanrasset
];

const SPINE_PATH = EAST_WEST_AUTOROUTE_LONLAT.map(
  (pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`
).join(" ");

const SAHARA_N1_PATH = TRANSSAHARAN_N1_LONLAT.map(
  (pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`
).join(" ");

const SOUTHERN_CITIES = [
  { name: "Constantine", coords: [6.61, 36.36], dx: 12, dy: 4, align: "start" },
  { name: "Béchar · 08", coords: [-2.22, 31.61], dx: -10, dy: 4, align: "end" },
  { name: "Ghardaïa · 47", coords: [3.67, 32.49], dx: 12, dy: 4, align: "start" },
  { name: "Tamanrasset · 11", coords: [5.52, 22.79], dx: 12, dy: 4, align: "start" },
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
    zoomX: "24%",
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
    zoomX: "39%",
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
    zoomX: "54%",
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
  const [selectedId, setSelectedId] = useState("alger");
  const activeHub = WILAYA_HUBS.find((h) => h.id === selectedId) || WILAYA_HUBS[3];
  const [activeX, activeY] = proj(activeHub.coords);

  return (
    <section id="algeria-map" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-campus">
            CORRIDORS · ALGÉRIE
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold uppercase leading-[1.0] tracking-[-0.02em] text-charcoal sm:text-4xl lg:text-[2.6rem]">
            ACROSS WILAYAS.
          </h2>
        </div>
        <p className="max-w-xs text-sm leading-relaxed text-muted">
          Verified student routes along the 1,216 km Autoroute Est-Ouest and northern university
          hubs.
        </p>
      </div>

      <div className="grid gap-5 rounded-[26px] border border-border bg-surface p-5 sm:p-7 lg:grid-cols-12 lg:items-stretch">
        {/* Left: High-Accuracy Natural Earth Map of Algeria + Magnified Northern Corridor Strip */}
        <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-border bg-ivory p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              <Compass className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
              Algeria · 50m Geographic Outline
            </span>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[10px] text-campus">
              {activeHub.coords[1].toFixed(2)}° N · {activeHub.coords[0].toFixed(2)}° E
            </span>
          </div>

          <svg
            viewBox="0 0 600 500"
            role="img"
            aria-label="Accurate map of Algeria highlighting the Autoroute Est-Ouest and southern arteries"
            className="mx-auto h-auto max-h-[340px] w-full"
          >
            <defs>
              <radialGradient id="dzNorthGlow" cx="56%" cy="16%" r="52%">
                <stop offset="0%" stopColor="rgba(248, 194, 214, 0.2)" />
                <stop offset="55%" stopColor="rgba(248, 194, 214, 0.05)" />
                <stop offset="100%" stopColor="rgba(248, 194, 214, 0)" />
              </radialGradient>
              <linearGradient id="dzBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(248, 194, 214, 0.72)" />
                <stop offset="50%" stopColor="rgba(248, 194, 214, 0.35)" />
                <stop offset="100%" stopColor="rgba(248, 194, 214, 0.62)" />
              </linearGradient>
              <linearGradient id="dzAutorouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F5B6CE" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#FCE7F3" stopOpacity="1" />
                <stop offset="100%" stopColor="#F5B6CE" stopOpacity="0.6" />
              </linearGradient>
            </defs>

            {/* Coordinate Graticule */}
            {[80, 175, 270, 365, 460].map((yPos) => (
              <line
                key={`lat-${yPos}`}
                x1="24"
                y1={yPos}
                x2="576"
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
              x="295"
              y="32"
              textAnchor="middle"
              fill="rgba(255,255,255,0.22)"
              fontSize="10"
              letterSpacing="4"
              fontFamily="JetBrains Mono, monospace"
            >
              MER MÉDITERRANÉE
            </text>

            {/* True 139-Vertex Natural Earth Silhouette of Algeria */}
            <path
              d={BORDER_PATH}
              fill="url(#dzNorthGlow)"
              stroke="url(#dzBorderGrad)"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Trans-Saharan RN1 Highway toward Ghardaïa & Tamanrasset */}
            <path
              d={SAHARA_N1_PATH}
              fill="none"
              stroke="rgba(248, 194, 214, 0.24)"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />

            {/* Northern Coastal Zoom Framing Box (indicates magnified strip below) */}
            <rect
              x="220"
              y="40"
              width="222"
              height="48"
              rx="8"
              fill="rgba(245, 182, 206, 0.05)"
              stroke="rgba(248, 194, 214, 0.35)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Autoroute Est-Ouest Luminous Coast Artery */}
            <path
              d={SPINE_PATH}
              fill="none"
              stroke="rgba(245,182,206,0.26)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={SPINE_PATH}
              fill="none"
              stroke="url(#dzAutorouteGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Saharan & Eastern National Orientation Cities */}
            {SOUTHERN_CITIES.map((city) => {
              const [cx, cy] = proj(city.coords);
              return (
                <g key={city.name}>
                  <circle cx={cx} cy={cy} r="2.8" fill="rgba(248,194,214,0.55)" />
                  <text
                    x={cx + city.dx}
                    y={cy + city.dy}
                    textAnchor={city.align}
                    fill="rgba(255,255,255,0.42)"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {city.name}
                  </text>
                </g>
              );
            })}

            {/* Clickable Wilaya Nodes on National Map */}
            {WILAYA_HUBS.map((hub) => {
              const [cx, cy] = proj(hub.coords);
              const isSelected = hub.id === activeHub.id;
              return (
                <circle
                  key={`dot-${hub.id}`}
                  cx={cx}
                  cy={cy}
                  r={isSelected ? "5.2" : "3.2"}
                  fill={isSelected ? "#F5B6CE" : "#18181D"}
                  stroke="#FCE7F3"
                  strokeWidth={isSelected ? "2" : "1.2"}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(hub.id)}
                />
              );
            })}

            {/* Active Pulse Ring + Callout on Selected National Coordinate */}
            <circle
              cx={activeX}
              cy={activeY}
              r="14"
              fill="none"
              stroke="#F8C2D6"
              strokeOpacity="0.6"
              strokeWidth="1.3"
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

          {/* Magnified Coastal Autoroute Zoom Inset Strip (zero label collision) */}
          <div className="rounded-[14px] border border-border bg-surface/85 px-4 py-3.5">
            <div className="mb-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-muted">
              <span>Zoom · Northern Autoroute Est-Ouest (Oran ↔ Béjaïa)</span>
              <span className="text-campus">Click city node</span>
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
                          : "text-muted group-hover:text-charcoal"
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
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              Select a Wilaya hub
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {WILAYA_HUBS.map((hub) => {
                const active = hub.id === activeHub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => setSelectedId(hub.id)}
                    className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "border-forest bg-forest text-onforest"
                        : "border-border bg-elevated text-charcoal hover:border-campus/50"
                    }`}
                  >
                    {hub.code} · {hub.wilaya}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[20px] border border-border bg-elevated/60 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-campus">
                  Wilaya {activeHub.code}
                </p>
                <h3 className="mt-1 font-heading text-2xl font-bold tracking-tight text-charcoal">
                  {activeHub.wilaya}
                </h3>
              </div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-campus">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted">{activeHub.summary}</p>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
              <div>
                <dt className="font-mono uppercase text-muted">Primary Campuses</dt>
                <dd className="mt-1 font-semibold text-charcoal">{activeHub.campus}</dd>
              </div>
              <div>
                <dt className="font-mono uppercase text-muted">Typical Share</dt>
                <dd className="mt-1 font-mono font-semibold text-campus">
                  {activeHub.typicalFare}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono uppercase text-muted">Autoroute Axis</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-medium text-charcoal">
                  <Navigation className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
                  {activeHub.corridor} · {activeHub.distance}
                </dd>
              </div>
            </dl>
          </div>

          <Link
            to={`/explore?${activeHub.queryParam}=${encodeURIComponent(activeHub.searchValue)}`}
            className="btn-press inline-flex min-h-[46px] items-center justify-between rounded-full bg-forest px-5 text-sm font-semibold text-onforest transition-all duration-150 hover:bg-forest-hover"
          >
            <span>Browse {activeHub.wilaya} rides</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
