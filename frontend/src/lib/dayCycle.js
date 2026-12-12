/**
 * Shared "journey" clock used by the desktop 3D scene and the mobile hero.
 *
 * The story runs left to right: you start at CAMPUS in bright daylight,
 * drive along the Autoroute through a golden SUNSET, and arrive HOME at night.
 * `t` is the 0..1 scroll progress of the hero.
 */

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export const smoothstep = (x, min, max) => {
  const k = clamp01((x - min) / (max - min));
  return k * k * (3 - 2 * k);
};

export function dayCycle(t) {
  const sunset = smoothstep(t, 0.18, 0.42) * (1 - smoothstep(t, 0.6, 0.82));
  const night = smoothstep(t, 0.58, 0.86);
  const day = clamp01(1 - sunset - night);
  // 08:00 at campus -> golden sunset ~17:30 mid-route -> 21:30 at home
  const k = clamp01(t);
  const hour = k < 0.5 ? 8 + k * 19 : 17.5 + (k - 0.5) * 8;
  let phase = "campus";
  if (t >= 0.32) phase = "road";
  if (t >= 0.7) phase = "home";
  return { sunset, night, day, hour, phase };
}

export function formatClock(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/* ---- colour helpers for the CSS (mobile) hero ---- */

const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const css = (c) => `rgb(${c.map((v) => Math.round(v)).join(",")})`;

const SKY = {
  day: { top: hex(0x4a7bc0), mid: hex(0x9cb8e0), hor: hex(0xfbe0e8) },
  sunset: { top: hex(0x2c1740), mid: hex(0xb0456f), hor: hex(0xffb27a) },
  night: { top: hex(0x04030a), mid: hex(0x120820), hor: hex(0x3a1226) },
};

const HILL = {
  far: { day: hex(0x7c9a8c), sunset: hex(0x6a3a56), night: hex(0x120a1a) },
  mid: { day: hex(0x5f8250), sunset: hex(0x4a2a3c), night: hex(0x0d0813) },
  near: { day: hex(0x4a6b3d), sunset: hex(0x34202e), night: hex(0x08050c) },
  road: { day: hex(0x3b3d44), sunset: hex(0x241f2a), night: hex(0x0b0b10) },
};

function blend3(p, c) {
  // chain like the 3D scene: day -> sunset -> night
  const first = mix(p.day, p.sunset, c.sunset);
  return mix(first, p.night, c.night);
}

export function skyPalette(t) {
  const c = dayCycle(t);
  const sky = {
    top: css(blend3({ day: SKY.day.top, sunset: SKY.sunset.top, night: SKY.night.top }, c)),
    mid: css(blend3({ day: SKY.day.mid, sunset: SKY.sunset.mid, night: SKY.night.mid }, c)),
    hor: css(blend3({ day: SKY.day.hor, sunset: SKY.sunset.hor, night: SKY.night.hor }, c)),
  };
  const land = {
    far: css(blend3(HILL.far, c)),
    mid: css(blend3(HILL.mid, c)),
    near: css(blend3(HILL.near, c)),
    road: css(blend3(HILL.road, c)),
  };
  return { ...c, sky, land };
}

/** Blend three hex colours (day -> sunset -> night) for a given cycle. */
export function tone(cycle, dayHex, sunsetHex, nightHex) {
  return css(mix(mix(hex(dayHex), hex(sunsetHex), cycle.sunset), hex(nightHex), cycle.night));
}
