import { useI18n } from "../i18n/I18nContext";

const OPTIONS = [
  { code: "en", label: "EN", full: "English" },
  { code: "fr", label: "FR", full: "Français" },
];

export function LanguageSwitcher({ className = "" }) {
  const { lang, setLang } = useI18n();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center rounded-full bg-white/[0.06] p-0.5 ring-1 ring-white/10 ${className}`}
    >
      {OPTIONS.map((o) => {
        const active = lang === o.code;
        return (
          <button
            key={o.code}
            type="button"
            onClick={() => setLang(o.code)}
            aria-pressed={active}
            lang={o.code}
            title={o.full}
            className={`min-h-[28px] min-w-[36px] rounded-full px-2.5 font-mono text-[11px] font-semibold tracking-wider transition-colors ${
              active ? "bg-[#F8C2D6] text-[#0B0B0B]" : "text-white/55 hover:text-white"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
