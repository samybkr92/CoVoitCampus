import { useCallback, useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nContext";

const SPLASH_MS = 5000;
const SESSION_KEY = "covoitcampus_splash_v1";

function shouldShowSplash() {
  if (typeof window === "undefined") return false;
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
    const flag = new URLSearchParams(window.location.search).get("splash");
    if (flag === "0") return false;
    if (flag === "1") return true;
    return window.sessionStorage.getItem(SESSION_KEY) !== "1";
  } catch {
    return false;
  }
}

/**
 * 5 second, fully CSS-driven brand intro (see .splash-* keyframes in index.css).
 *
 *  0.0s  frame draws itself, glow wakes up
 *  0.9s  the two autoroute ribbons rise and converge, apex diamond drops in
 *  2.2s  carpool bridge draws, driver + passenger nodes pop
 *  3.0s  centre-line dashes stream down the road, wordmark resolves
 *  4.4s  everything lifts away and the page is revealed
 *
 * Shown once per browser session. Click, tap, Enter, Space or Esc skips it.
 */
export function LogoSplash() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(shouldShowSplash);
  const [leaving, setLeaving] = useState(false);

  const finish = useCallback(() => {
    setLeaving(true);
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // storage can be unavailable (private mode); the splash just replays next load
    }
    window.setTimeout(() => setVisible(false), 650);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const timer = window.setTimeout(finish, SPLASH_MS - 650);
    const onKey = (e) => {
      if (["Escape", "Enter", " "].includes(e.key)) finish();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, finish]);

  if (!visible) return null;

  return (
    <div
      role="presentation"
      onClick={finish}
      className={`splash-root fixed inset-0 z-[200] flex cursor-pointer select-none flex-col items-center justify-center bg-black ${
        leaving ? "splash-leaving" : ""
      }`}
    >
      <div className="splash-aurora" aria-hidden="true" />

      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="splash-logo relative h-36 w-36 sm:h-44 sm:w-44"
      >
        <defs>
          <linearGradient id="sp-rim" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8C2D6" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#F8C2D6" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient
            id="sp-lane"
            x1="20"
            y1="9"
            x2="20"
            y2="33"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F8C2D6" />
          </linearGradient>
          <radialGradient
            id="sp-glow"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(20 15) rotate(90) scale(18)"
          >
            <stop offset="0%" stopColor="#F8C2D6" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#09090C" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="1" y="1" width="38" height="38" rx="10.5" fill="#09090C" className="splash-fill" />
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10.5"
          stroke="url(#sp-rim)"
          strokeWidth="1.4"
          pathLength="1"
          className="splash-frame"
        />
        <rect
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          rx="9"
          fill="url(#sp-glow)"
          className="splash-glow"
        />

        <path
          d="M9.5 19.5C11 13.8 15 10.4 20 10.4C25 10.4 29 13.8 30.5 19.5"
          stroke="#F8C2D6"
          strokeOpacity="0.32"
          strokeWidth="1.2"
          strokeLinecap="round"
          pathLength="1"
          className="splash-horizon"
        />

        <path
          d="M7.8 31.2L14.8 14.4H17.8L12.6 31.2H7.8Z"
          fill="#FFFFFF"
          className="splash-ribbon splash-ribbon-l"
        />
        <path
          d="M32.2 31.2L25.2 14.4H22.2L27.4 31.2H32.2Z"
          fill="url(#sp-lane)"
          className="splash-ribbon splash-ribbon-r"
        />
        <path
          d="M20 6.8L22.5 9.8L20 12.8L17.5 9.8L20 6.8Z"
          fill="#F8C2D6"
          className="splash-apex"
        />

        <path
          d="M13.6 23.6C15.6 22.1 17.7 21.5 20 21.5C22.3 21.5 24.4 22.1 26.4 23.6"
          stroke="#FFFFFF"
          strokeOpacity="0.9"
          strokeWidth="1.5"
          strokeLinecap="round"
          pathLength="1"
          className="splash-bridge"
        />
        <circle cx="14.5" cy="23.4" r="1.45" fill="#F8C2D6" className="splash-node splash-node-a" />
        <circle cx="25.5" cy="23.4" r="1.45" fill="#FFFFFF" className="splash-node splash-node-b" />

        <rect
          x="19.25"
          y="15.2"
          width="1.5"
          height="3.1"
          rx="0.75"
          fill="#F8C2D6"
          className="splash-dash splash-dash-1"
        />
        <rect
          x="19.1"
          y="20.2"
          width="1.8"
          height="4"
          rx="0.9"
          fill="#F8C2D6"
          className="splash-dash splash-dash-2"
        />
        <rect
          x="18.9"
          y="26"
          width="2.2"
          height="5.2"
          rx="1.1"
          fill="#F8C2D6"
          className="splash-dash splash-dash-3"
        />
        <path
          d="M7.5 32.8H32.5"
          stroke="#F8C2D6"
          strokeOpacity="0.35"
          strokeWidth="1.1"
          strokeLinecap="round"
          className="splash-ground"
        />
      </svg>

      <p className="splash-word font-wide relative mt-8 whitespace-nowrap text-[15px] font-semibold uppercase text-white sm:text-lg">
        COVOIT<span className="text-[#F8C2D6]">CAMPUS</span>
      </p>
      <p className="splash-tag relative mt-3 font-mono text-[10px] uppercase tracking-[0.28em] text-white/40">
        {t("Autoroute Est-Ouest")}
      </p>

      <div
        className="splash-bar absolute bottom-10 h-[2px] w-40 overflow-hidden rounded-full bg-white/10"
        aria-hidden="true"
      >
        <span className="splash-bar-fill block h-full rounded-full bg-[#F8C2D6]" />
      </div>
    </div>
  );
}
