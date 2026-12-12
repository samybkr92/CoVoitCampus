import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { dayCycle, skyPalette, smoothstep, tone } from "../lib/dayCycle";
import { JourneyHud } from "./JourneyHud";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../context/AuthContext";
import { getAccountRole } from "../lib/roles";

// deterministic star field (percent coords) so SSR/hydration and re-renders are stable
const STARS = Array.from({ length: 34 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return {
    x: (a - Math.floor(a)) * 100,
    y: (b - Math.floor(b)) * 46,
    r: 1 + ((i * 7) % 3) * 0.55,
    d: (i % 5) * 0.6,
  };
});

function Palm({ x, y, h, lean, fill, leaf }) {
  const tx = x + lean;
  const ty = y - h;
  return (
    <g>
      <path
        d={`M${x} ${y} Q${x + lean * 0.2} ${y - h * 0.55} ${tx} ${ty}`}
        stroke={fill}
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      {[-70, -38, -8, 24, 56, 82].map((deg) => (
        <path
          key={deg}
          d={`M${tx} ${ty} q${deg * 0.2} ${-12 + Math.abs(deg) * 0.05} ${deg * 0.42} ${3 + Math.abs(deg) * 0.1}`}
          stroke={leaf}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </g>
  );
}

function Cypress({ x, y, h, fill }) {
  return (
    <g>
      <rect x={x - 0.8} y={y - 6} width="1.6" height="6" fill={fill} />
      <path
        d={`M${x} ${y - h} C${x + 7} ${y - h * 0.62} ${x + 6} ${y - 6} ${x} ${y - 5} C${x - 6} ${y - 6} ${x - 7} ${y - h * 0.62} ${x} ${y - h}Z`}
        fill={fill}
      />
    </g>
  );
}

function Lamp({ x, glow }) {
  return (
    <g>
      <circle cx={x + 9} cy="168" r="22" fill="url(#mh-lamp)" opacity={glow} />
      <path
        d={`M${x} 236 V172 Q${x} 166 ${x + 7} 166 H${x + 11}`}
        stroke="#2b2630"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <rect
        x={x + 7}
        y="165"
        width="7"
        height="2.4"
        rx="1.2"
        fill={glow > 0.15 ? "#FFE3B8" : "#6a6670"}
      />
    </g>
  );
}

export function MobileHero({ progress }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const role = getAccountRole(user);
  const norm = Math.min(1, Math.max(0, (progress - 0.05) / 0.9));
  const pal = useMemo(() => skyPalette(norm), [norm]);
  const c = dayCycle(norm);
  const lampGlow = Math.min(1, c.night + c.sunset * 0.55);
  const windowGlow = Math.min(1, c.night * 1.1 + c.sunset * 0.25);

  // sun sinks through sunset; moon rises with the night
  const sunT = smoothstep(norm, 0.04, 0.64);
  const sunX = 78 - sunT * 14;
  const sunY = 20 + sunT * 44;
  const sunOpacity = Math.max(0, 1 - c.night * 1.4);
  const moonY = 40 - c.night * 20;

  const carX = 22 + smoothstep(norm, 0, 1) * 290;
  const dashOffset = -norm * 520;

  const bodyWall = tone(c, 0xe9e5ea, 0x8a6a78, 0x241c2c);
  const roofTone = tone(c, 0xc9573f, 0x7a3a3a, 0x2a1418);
  const campusWall = tone(c, 0xf1eff3, 0x9a7b8c, 0x211a2a);
  const winColor = tone(c, 0x8fb4d6, 0xffc98a, 0xffd89a);
  const treeFill = tone(c, 0x3f6a46, 0x2c1b27, 0x07050a);
  const trunkFill = tone(c, 0x6b4a3e, 0x3a2430, 0x0b080d);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: `linear-gradient(180deg, ${pal.sky.top} 0%, ${pal.sky.mid} 46%, ${pal.sky.hor} 66%)`,
      }}
    >
      {/* stars */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: c.night }}
        aria-hidden="true"
      >
        {STARS.map((s, i) => (
          <span
            key={i}
            className="mh-star absolute rounded-full bg-white"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.r,
              height: s.r,
              animationDelay: `${s.d}s`,
            }}
          />
        ))}
      </div>

      {/* sun */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: `${sunX}%`,
          top: `${sunY}%`,
          width: 120,
          height: 120,
          opacity: sunOpacity,
          background:
            "radial-gradient(circle, rgba(255,250,235,1) 0 17%, rgba(255,226,170,0.85) 26%, rgba(255,180,120,0.3) 52%, rgba(255,160,120,0) 72%)",
        }}
        aria-hidden="true"
      />
      {/* moon */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: "74%", top: `${moonY}%`, opacity: c.night }}
        aria-hidden="true"
      >
        <svg width="54" height="54" viewBox="0 0 54 54">
          <defs>
            <radialGradient id="mh-moon" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="27" cy="27" r="26" fill="url(#mh-moon)" />
          <path d="M33 11a17 17 0 1 0 10 25 14 14 0 0 1-10-25Z" fill="#F3EEF4" />
        </svg>
      </div>

      {/* drifting clouds */}
      <div
        className="mh-clouds pointer-events-none absolute inset-x-0 top-[26%]"
        style={{ opacity: Math.max(0, 0.75 - c.night * 0.7) }}
        aria-hidden="true"
      >
        <span className="mh-cloud absolute left-[8%] h-6 w-24 rounded-full bg-white/70 blur-[3px]" />
        <span className="mh-cloud absolute left-[52%] top-10 h-5 w-20 rounded-full bg-white/60 blur-[3px] [animation-delay:-14s]" />
      </div>

      {/* scene */}
      <div className="absolute inset-x-0 bottom-[132px]" style={{ height: "min(340px, 44svh)" }}>
        <svg
          viewBox="0 0 390 340"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="mh-lamp" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE9C4" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFB070" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="mh-home-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFC987" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#FFB070" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mh-beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFF3CF" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFF3CF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path d="M0 126 C48 96 112 104 172 122 S292 100 390 116 V340 H0Z" fill={pal.land.far} />
          <path d="M0 156 C62 134 132 140 202 156 S322 140 390 154 V340 H0Z" fill={pal.land.mid} />

          {/* CAMPUS (left) */}
          <g transform="translate(14 102)">
            <rect x="58" y="0" width="20" height="32" rx="2" fill={campusWall} />
            <rect x="0" y="30" width="92" height="40" rx="3" fill={campusWall} />
            <rect
              x="-4"
              y="25"
              width="100"
              height="6"
              rx="2"
              fill={tone(c, 0x3a3440, 0x2a2030, 0x120d18)}
            />
            {[8, 26, 44, 62, 78].map((x) => (
              <rect
                key={x}
                x={x}
                y="40"
                width="9"
                height="16"
                rx="1.5"
                fill={winColor}
                opacity={0.75 + windowGlow * 0.25}
              />
            ))}
            <rect x="62" y="6" width="12" height="3" rx="1" fill={winColor} />
            <rect x="62" y="13" width="12" height="3" rx="1" fill={winColor} />
            <text
              x="46"
              y="-6"
              textAnchor="middle"
              fontSize="8"
              fontFamily="ui-monospace, monospace"
              letterSpacing="2"
              fill={tone(c, 0x1c2433, 0xffe9d4, 0xf8c2d6)}
            >
              {t("Campus").toUpperCase()}
            </text>
          </g>

          {/* HOME (right) */}
          <g transform="translate(286 106)">
            <circle cx="35" cy="42" r="54" fill="url(#mh-home-glow)" opacity={windowGlow * 0.9} />
            <rect x="52" y="8" width="7" height="18" fill={roofTone} />
            <rect x="0" y="34" width="70" height="38" fill={bodyWall} />
            <path d="M-5 36 L35 6 L75 36Z" fill={roofTone} />
            <rect
              x="8"
              y="44"
              width="16"
              height="15"
              rx="1.5"
              fill={winColor}
              opacity={0.6 + windowGlow * 0.4}
            />
            <rect
              x="46"
              y="44"
              width="16"
              height="15"
              rx="1.5"
              fill={winColor}
              opacity={0.6 + windowGlow * 0.4}
            />
            <rect
              x="29"
              y="50"
              width="12"
              height="22"
              rx="1.5"
              fill={tone(c, 0x6b4a3e, 0x4a2c32, 0x3a2216)}
            />
            <text
              x="35"
              y="-6"
              textAnchor="middle"
              fontSize="8"
              fontFamily="ui-monospace, monospace"
              letterSpacing="2"
              fill={tone(c, 0x1c2433, 0xffe9d4, 0xf8c2d6)}
            >
              {t("Home").toUpperCase()}
            </text>
          </g>

          {/* trees */}
          <Cypress x={126} y={184} h={44} fill={treeFill} />
          <Cypress x={262} y={186} h={38} fill={treeFill} />
          <Palm x={150} y={186} h={46} lean={-6} fill={trunkFill} leaf={treeFill} />
          <Palm x={238} y={188} h={42} lean={7} fill={trunkFill} leaf={treeFill} />
          <path d="M0 200 C80 192 200 198 390 192 V340 H0Z" fill={pal.land.near} />
          <Palm x={372} y={214} h={62} lean={-9} fill={trunkFill} leaf={treeFill} />

          {/* road */}
          <rect x="0" y="234" width="390" height="62" fill={pal.land.road} />
          <rect x="0" y="234" width="390" height="2.2" fill="#fff" opacity="0.28" />
          <rect x="0" y="293" width="390" height="2.2" fill="#fff" opacity="0.2" />
          <line
            x1="-10"
            x2="400"
            y1="264"
            y2="264"
            stroke="#F8C2D6"
            strokeOpacity="0.85"
            strokeWidth="2.2"
            strokeDasharray="18 16"
            strokeDashoffset={dashOffset}
          />
          <Lamp x={96} glow={lampGlow} />
          <Lamp x={268} glow={lampGlow} />

          {/* car */}
          <g transform={`translate(${carX} 246)`} className="mh-car">
            <g transform="scale(1.15)">
              <polygon
                points="76,20 150,10 150,30 76,28"
                fill="url(#mh-beam)"
                opacity={c.night * 0.9}
              />
              <path
                d="M0 22C0 14 6 12 14 11L24 4C30 1 44 1 50 4L62 11C70 12 76 14 76 22V27H0Z"
                fill="#F8C2D6"
              />
              <path d="M26 6C31 3.6 43 3.6 48 6L56 11H18Z" fill="#1d1a22" opacity="0.88" />
              <rect
                x="0"
                y="19"
                width="5"
                height="3"
                rx="1.5"
                fill="#ff5a6a"
                opacity={0.7 + c.night * 0.3}
              />
              <rect
                x="71"
                y="18"
                width="5"
                height="3.2"
                rx="1.6"
                fill="#FFF3CF"
                opacity={0.6 + c.night * 0.4}
              />
              <circle cx="17" cy="27" r="5.4" fill="#141217" stroke="#3a3640" strokeWidth="1.4" />
              <circle cx="60" cy="27" r="5.4" fill="#141217" stroke="#3a3640" strokeWidth="1.4" />
            </g>
          </g>
        </svg>
      </div>

      {/* ground below the scene (keeps colour continuous behind the CTA panel) */}
      <div
        className="absolute inset-x-0 bottom-0 h-[134px]"
        style={{ background: pal.land.near }}
      />

      {/* readability scrims */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[58%]"
        style={{
          background: `linear-gradient(180deg, rgba(4,6,16,${(0.34 + c.night * 0.28).toFixed(3)}) 0%, rgba(4,6,16,${(0.14 + c.night * 0.14).toFixed(3)}) 55%, rgba(4,6,16,0) 100%)`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[220px]"
        style={{
          background: "linear-gradient(0deg, #000 0%, rgba(0,0,0,0.92) 38%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* copy */}
      <div className="absolute inset-x-0 top-0 z-10 px-5 pt-6 text-white">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#F8C2D6]">
          {t("Autoroute Est-Ouest")} &middot; {t("Student network")}
        </p>
        <h1 className="font-wide mt-2.5 text-[clamp(1.85rem,9.2vw,2.7rem)] font-semibold leading-[1.02] tracking-[-0.02em] [text-shadow:0_2px_28px_rgba(0,0,0,0.5)]">
          COVOIT<span className="text-[#F8C2D6]">CAMPUS</span>
        </h1>
        <p className="mt-2.5 max-w-[19rem] text-[15px] leading-snug text-white/85 [text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          {t("Share the ride home. Fill every empty seat between campus and your town.")}
        </p>
        <JourneyHud progress={progress} className="mt-4 max-w-full" />
      </div>

      {/* CTAs: thumb zone */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-3">
        <p className="mb-2.5 flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
          {t("Scroll to drive home")}
          <ChevronDown className="mh-bounce h-3 w-3" aria-hidden="true" />
        </p>
        <Link
          to="/explore"
          className="btn-press flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F8C2D6] text-[15px] font-semibold text-[#0B0B0B] shadow-[0_8px_30px_-8px_rgba(248,194,214,0.55)] transition-colors active:bg-[#FCE0EB]"
        >
          {t("Find a ride")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <Link
            to={
              role === "driver" ? "/publish" : role === "passenger" ? "/my-bookings" : "/register"
            }
            className="btn-press flex min-h-[46px] items-center justify-center rounded-2xl bg-white/[0.08] text-[13.5px] font-medium text-white ring-1 ring-white/15 backdrop-blur-md active:bg-white/15"
          >
            {role === "driver"
              ? t("Publish a ride")
              : role === "passenger"
                ? t("My bookings")
                : t("Create account")}
          </Link>
          <a
            href="#search-band"
            className="btn-press flex min-h-[46px] items-center justify-center rounded-2xl bg-white/[0.08] text-[13.5px] font-medium text-white ring-1 ring-white/15 backdrop-blur-md active:bg-white/15"
          >
            {t("Search route")}
          </a>
        </div>
      </div>
    </div>
  );
}
