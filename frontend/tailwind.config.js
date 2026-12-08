/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "rgb(var(--color-forest) / <alpha-value>)",
          hover: "rgb(var(--color-forest-hover) / <alpha-value>)",
        },
        onforest: "rgb(var(--color-on-forest) / <alpha-value>)",
        campus: {
          DEFAULT: "rgb(var(--color-campus) / <alpha-value>)",
          hover: "rgb(var(--color-campus-hover) / <alpha-value>)",
        },
        sage: {
          DEFAULT: "rgb(var(--color-sage) / <alpha-value>)",
          strong: "rgb(var(--color-sage-strong) / <alpha-value>)",
        },
        ivory: "rgb(var(--color-ivory) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        elevated: "rgb(var(--color-elevated) / <alpha-value>)",
        charcoal: "rgb(var(--color-charcoal) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",
        amberbrand: {
          DEFAULT: "rgb(var(--color-amber) / <alpha-value>)",
          soft: "rgb(var(--color-amber-soft) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--color-danger) / <alpha-value>)",
          soft: "rgb(var(--color-danger-soft) / <alpha-value>)",
        },
        success: {
          DEFAULT: "rgb(var(--color-success) / <alpha-value>)",
          soft: "rgb(var(--color-success-soft) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: ['"Syne"', '"Plus Jakarta Sans"', "sans-serif"],
        heading: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        window: "var(--shadow-window)",
        windowLg: "var(--shadow-window-lg)",
        card: "var(--shadow-window)",
        cardHover: "var(--shadow-window-lg)",
      },
      borderRadius: {
        card: "20px",
        window: "22px",
        panel: "14px",
        control: "12px",
        dialog: "24px",
      },
    },
  },
  plugins: [],
};
