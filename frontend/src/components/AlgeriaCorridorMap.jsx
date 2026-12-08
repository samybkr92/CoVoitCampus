import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, MapPin, Navigation } from "lucide-react";

const ALGERIA_BORDER_LONLAT = [
  [-2.2, 35.1],
  [-0.6, 35.7],
  [1.3, 36.5],
  [2.45, 36.6],
  [3.18, 36.78],
  [3.6, 36.82],
  [5.05, 36.76],
  [6.4, 37.0],
  [7.75, 36.9],
  [8.6, 36.8],
  [8.3, 35.4],
  [8.4, 33.8],
  [9.5, 30.1],
  [10.0, 26.5],
  [12.0, 23.5],
  [8.5, 20.8],
  [5.8, 19.1],
  [3.2, 19.8],
  [1.2, 21.6],
  [-3.2, 24.8],
  [-4.8, 25.0],
  [-8.67, 27.67],
  [-8.67, 28.7],
  [-5.6, 29.8],
  [-2.8, 31.8],
  [-1.7, 33.4],
];

const AUTOROUTE_SPINE_LONLAT = [
  [-0.63, 35.69],
  [1.3, 36.17],
  [2.45, 36.59],
  [2.88, 36.5],
  [3.18, 36.71],
  [3.47, 36.76],
  [4.06, 36.7],
  [5.04, 36.75],
  [6.61, 36.36],
  [7.75, 36.9],
];

function proj([lon, lat]) {
  const x = Number((35 + ((lon + 9.5) / 22.0) * 570).toFixed(1));
  const y = Number((550 - ((lat - 18.5) / 19.1) * 515).toFixed(1));
  return [x, y];
}

const BORDER_PATH =
  ALGERIA_BORDER_LONLAT.map((pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`).join(" ") +
  " Z";

const SPINE_PATH = AUTOROUTE_SPINE_LONLAT.map(
  (pt, i) => `${i === 0 ? "M" : "L"}${proj(pt).join(",")}`
).join(" ");

const WILAYA_HUBS = [
  {
    id: "alger",
    wilaya: "Alger",
    code: "16",
    queryParam: "destination",
    searchValue: "USTHB",
    coords: [3.18, 36.71],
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
    campus: "Université M'Hamed Bougara (UMBB)",
    corridor: "RN5 / Autoroute Est · Boudouaou · Rouiba",
    typicalFare: "140 – 220 DZD",
    distance: "45 km east of Algiers",
    summary:
      "High-frequency morning corridor linking Boumerdès Centre, Corso, and Boudouaou straight toward USTHB & central Algiers gates.",
  },
  {
    id: "blida",
    wilaya: "Blida",
    code: "09",
    queryParam: "departure",
    searchValue: "Boufarik",
    coords: [2.88, 36.5],
    campus: "Université de Blida 1 — Soumaa",
    corridor: "Autoroute Nord-Sud A1 · Boufarik · Birkhadem",
    typicalFare: "140 – 240 DZD",
    distance: "48 km south of Algiers",
    summary:
      "Direct Mitidja valley express corridor across Soumaa, Boufarik, and Birtouta serving engineering & medical campuses.",
  },
  {
    id: "tipaza",
    wilaya: "Tipaza",
    code: "42",
    queryParam: "departure",
    searchValue: "Tipaza",
    coords: [2.45, 36.59],
    campus: "Koléa Campus · Alger 3 Dely Ibrahim",
    corridor: "Coastal Express West · Zéralda · Chéraga",
    typicalFare: "220 – 340 DZD",
    distance: "64 km west of Algiers",
    summary:
      "Scenic coastal morning route picking up along Tipaza, Bou Ismaïl, Koléa, and Zéralda directly to western Algiers hubs.",
  },
  {
    id: "tizi",
    wilaya: "Tizi Ouzou",
    code: "15",
    queryParam: "departure",
    searchValue: "Tizi Ouzou",
    coords: [4.06, 36.7],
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
    campus: "Campus Targa Ouzemmour & Amizour",
    corridor: "Pénétrante Autoroutière Ahnif · El Kseur · Akbou",
    typicalFare: "180 – 380 DZD",
    distance: "Soummam Valley Axis",
    summary:
      "Active valley student network bridging Akbou, Sidi Aïch, and El Kseur directly onto Amizour and Targa Ouzemmour campuses.",
  },
  {
    id: "oran",
    wilaya: "Oran",
    code: "31",
    queryParam: "departure",
    searchValue: "Oran",
    coords: [-0.63, 35.69],
    campus: "USTO-MB · Université Oran 1 & 2",
    corridor: "Autoroute Est-Ouest West Sector",
    typicalFare: "150 – 400 DZD",
    distance: "Western Corridor Anchor",
    summary:
      "Western metropolitan autoroute gateway linking Bir El Djir, Es Sénia, and regional inter-wilaya student departures.",
  },
];

export function AlgeriaCorridorMap() {
  const [selectedId, setSelectedId] = useState("alger");
  const activeHub = WILAYA_HUBS.find((h) => h.id === selectedId) || WILAYA_HUBS[0];

  return (
    <section id="algeria-map" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-campus">
            CORRIDORS · ALGÉRIE
          </p>
          <h2 className="font-display mt-2 text-3xl font-extrabold uppercase tracking-[-0.03em] text-charcoal sm:text-4xl lg:text-[2.8rem]">
            ACROSS WILAYAS.
          </h2>
        </div>
        <p className="max-w-xs text-sm leading-relaxed text-muted">
          Explore verified student routes following the Autoroute Est-Ouest and northern university
          hubs.
        </p>
      </div>

      <div className="grid gap-5 rounded-[26px] border border-border bg-surface p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
        {/* Left: Crisp Stylized Vector Map of Algeria */}
        <div className="relative overflow-hidden rounded-[20px] border border-border bg-ivory p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              <Compass className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
              Algerian National Axis
            </span>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[10px] text-campus">
              {activeHub.coords[1].toFixed(2)}° N · {activeHub.coords[0].toFixed(2)}° E
            </span>
          </div>

          <svg
            viewBox="0 0 640 580"
            role="img"
            aria-label="Interactive map of Algeria highlighting university carpool corridors"
            className="mx-auto h-auto max-h-[380px] w-full"
          >
            <defs>
              <radialGradient id="dzHubGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(248, 194, 214, 0.55)" />
                <stop offset="100%" stopColor="rgba(248, 194, 214, 0)" />
              </radialGradient>
              <linearGradient id="dzSpineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F5B6CE" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#F8C2D6" stopOpacity="1" />
                <stop offset="100%" stopColor="#F5B6CE" stopOpacity="0.45" />
              </linearGradient>
            </defs>

            {/* Subtle coordinate latitude lines */}
            {[110, 210, 310, 410, 510].map((yPos) => (
              <line
                key={`lat-${yPos}`}
                x1="20"
                y1={yPos}
                x2="620"
                y2={yPos}
                stroke="rgba(255,255,255,0.04)"
                strokeDasharray="4 6"
              />
            ))}
            {[140, 260, 380, 500].map((xPos) => (
              <line
                key={`lon-${xPos}`}
                x1={xPos}
                y1="20"
                x2={xPos}
                y2="560"
                stroke="rgba(255,255,255,0.04)"
                strokeDasharray="4 6"
              />
            ))}

            {/* Algeria National Silhouette */}
            <path
              d={BORDER_PATH}
              fill="rgba(255,255,255,0.03)"
              stroke="rgba(248,194,214,0.36)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Coastal Autoroute Est-Ouest Trajectory */}
            <path
              d={SPINE_PATH}
              fill="none"
              stroke="rgba(245,182,206,0.22)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={SPINE_PATH}
              fill="none"
              stroke="url(#dzSpineGrad)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive University Hub Pins */}
            {WILAYA_HUBS.map((hub) => {
              const [cx, cy] = proj(hub.coords);
              const isSelected = hub.id === activeHub.id;
              return (
                <g
                  key={hub.id}
                  onClick={() => setSelectedId(hub.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${hub.wilaya} corridor`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(hub.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {isSelected && <circle cx={cx} cy={cy} r="28" fill="url(#dzHubGlow)" />}
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="14"
                      fill="none"
                      stroke="#F8C2D6"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? "7.5" : "5.2"}
                    fill={isSelected ? "#F5B6CE" : "#18181D"}
                    stroke="#F8C2D6"
                    strokeWidth={isSelected ? "2.4" : "1.6"}
                  />
                  {/* Label offsets to keep northern coastal cluster readable */}
                  {(hub.id === "alger" ||
                    hub.id === "oran" ||
                    hub.id === "bejaia" ||
                    hub.id === "blida") && (
                    <text
                      x={cx}
                      y={hub.id === "blida" ? cy + 20 : cy - 14}
                      textAnchor="middle"
                      fill={isSelected ? "#FAFAFA" : "#9E9EA9"}
                      fontSize="12"
                      fontWeight={isSelected ? "700" : "500"}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {hub.wilaya}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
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
