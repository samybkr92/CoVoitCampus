import { getLanguage, getLocale } from "../i18n/runtime";

export function formatDzd(value) {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) {
    return "0 DZD";
  }
  return `${Math.round(numeric).toLocaleString(getLanguage() === "fr" ? "fr-FR" : "en-US")} DZD`;
}

export function formatRideDateTime(isoString) {
  if (!isoString) return { date: "", time: "", full: "" };
  const d = new Date(isoString);
  const date = new Intl.DateTimeFormat(getLocale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Algiers",
  }).format(d);
  const time = new Intl.DateTimeFormat(getLocale(), {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Africa/Algiers",
  }).format(d);
  return { date, time, full: `${date} ${getLanguage() === "fr" ? "à" : "at"} ${time}` };
}

export function toLocalDateTimeInputs(isoString) {
  if (!isoString) return { date: "", time: "" };
  const d = new Date(isoString);
  const parts = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Africa/Algiers",
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour}:${map.minute}`,
  };
}

export function combineAlgiersDateTimeToIso(dateStr, timeStr) {
  // Algeria uses UTC+01:00 year-round (Africa/Algiers).
  return new Date(`${dateStr}T${timeStr}:00+01:00`).toISOString();
}

export function getInitials(name = "") {
  const tokens = name.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "ST";
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[1][0]}`.toUpperCase();
}
