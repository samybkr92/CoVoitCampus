import { FR_API } from "./fr.api";
import { FR_UI } from "./fr";

const FR = { ...FR_UI, ...FR_API };

// Current language for non-React code (api.js error messages, date/price formatting).
let currentLang = "en";
const warned = new Set();

export function setCurrentLanguage(lang) {
  currentLang = lang;
}

export function getLanguage() {
  return currentLang;
}

export function getLocale() {
  return currentLang === "fr" ? "fr-FR" : "en-GB";
}

/** Pure lookup: English source string -> translation, with {placeholder} interpolation. */
export function lookup(lang, key, vars) {
  let out = key;
  if (lang === "fr") {
    if (Object.prototype.hasOwnProperty.call(FR, key)) {
      out = FR[key];
    } else if (import.meta.env.DEV && !warned.has(key)) {
      warned.add(key);
      console.debug(`[i18n] missing FR translation: ${JSON.stringify(key)}`);
    }
  }
  if (vars) {
    out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
  }
  return out;
}

/** Translate outside React components (uses the language last selected in the UI). */
export function translate(key, vars) {
  return lookup(currentLang, key, vars);
}
