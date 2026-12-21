import { createContext, useContext, useEffect } from "react";

const FIXED_THEME = {
  theme: "dark",
  isDark: true,
};

const ThemeContext = createContext(FIXED_THEME);

export function ThemeProvider({ children }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("dark");
    root.style.colorScheme = "dark";
    try {
      window.localStorage.removeItem("covoitcampus_theme_v2");
    } catch {
      // Ignore storage cleanup failures
    }
  }, []);

  return <ThemeContext.Provider value={FIXED_THEME}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  return useContext(ThemeContext);
}
