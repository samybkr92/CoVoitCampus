import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { lookup, setCurrentLanguage } from "./runtime";

const STORAGE_KEY = "covoitcampus_lang";
const SUPPORTED = ["en", "fr"];

const I18nContext = createContext(null);

function detectLanguage() {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (SUPPORTED.includes(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  const nav = (window.navigator?.language || "en").toLowerCase();
  return nav.startsWith("fr") ? "fr" : "en";
}

/**
 * Tiny dictionary-based i18n. English source strings are the keys, so a missing
 * French entry gracefully falls back to English instead of showing a raw key.
 * Interpolation: t("Hello {name}", { name }).
 */
export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detectLanguage);
  setCurrentLanguage(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    if (!SUPPORTED.includes(next)) return;
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const t = useCallback((key, vars) => lookup(lang, key, vars), [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t, locale: lang === "fr" ? "fr-FR" : "en-GB" }),
    [lang, setLang, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
