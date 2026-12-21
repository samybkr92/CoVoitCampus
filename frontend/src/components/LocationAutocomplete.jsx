import { useEffect, useId, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { api } from "../lib/api";
import { useI18n } from "../i18n/I18nContext";

export function LocationAutocomplete({
  label,
  ariaLabel,
  hideLabel = false,
  inputClassName = "",
  dropdownDirection = "down",
  value,
  onChange,
  onSelectLocation,
  placeholder,
  helpText,
  error,
  required = false,
  selectedCoords = null,
}) {
  const { t } = useI18n();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const remoteAbortRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (remoteAbortRef.current) {
        remoteAbortRef.current.abort();
        remoteAbortRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (remoteAbortRef.current) {
      remoteAbortRef.current.abort();
      remoteAbortRef.current = null;
      setSearchingRemote(false);
    }

    const requestId = ++requestSeqRef.current;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!active || requestId !== requestSeqRef.current) return;
      try {
        const results = await api.searchLocations(value || "", false, {
          signal: controller.signal,
        });
        if (active && !controller.signal.aborted && requestId === requestSeqRef.current) {
          setOptions(Array.isArray(results) ? results : []);
        }
      } catch (err) {
        if (
          err?.name === "AbortError" ||
          !active ||
          controller.signal.aborted ||
          requestId !== requestSeqRef.current
        ) {
          return;
        }
        setOptions([]);
      }
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleRemoteLookup = async () => {
    const trimmed = value ? value.trim() : "";
    if (trimmed.length < 3) return;
    if (remoteAbortRef.current) {
      remoteAbortRef.current.abort();
    }
    const controller = new AbortController();
    remoteAbortRef.current = controller;
    const requestId = ++requestSeqRef.current;
    setSearchingRemote(true);
    try {
      const results = await api.searchLocations(trimmed, true, {
        signal: controller.signal,
      });
      if (
        isMountedRef.current &&
        !controller.signal.aborted &&
        requestId === requestSeqRef.current &&
        Array.isArray(results)
      ) {
        setOptions(results);
        setOpen(true);
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return;
      }
      // Ignore lookup failure; preset results remain usable
    } finally {
      if (remoteAbortRef.current === controller) {
        remoteAbortRef.current = null;
      }
      if (isMountedRef.current && requestId === requestSeqRef.current) {
        setSearchingRemote(false);
      }
    }
  };

  return (
    <div className="relative min-w-0">
      {hideLabel ? (
        <label htmlFor={inputId} className="sr-only">
          {ariaLabel || label || placeholder}
        </label>
      ) : (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={inputId} className="block text-sm font-medium text-charcoal">
            {label} {required && <span className="text-danger">*</span>}
          </label>
          {selectedCoords ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-campus">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Coordinates linked")}
            </span>
          ) : null}
        </div>
      )}

      <div className={`${hideLabel ? "" : "mt-1.5 "}flex gap-2`}>
        <input
          id={inputId}
          type="text"
          aria-label={ariaLabel || label || placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            if (onSelectLocation && !selectedCoords && value?.trim()) {
              const normalized = value.trim().toLowerCase();
              const exact = options.find((opt) => opt.name.toLowerCase() === normalized);
              if (exact) {
                onSelectLocation(exact);
              }
            }
            window.setTimeout(() => setOpen(false), 180);
          }}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={`min-h-[44px] min-w-0 flex-1 rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 placeholder:text-white/35 focus:outline-none ${
            error ? "ring-red-400/60" : "ring-white/[0.10] focus:ring-[#F8C2D6]/60"
          } ${inputClassName}`}
        />
        {onSelectLocation && (
          <button
            type="button"
            onClick={handleRemoteLookup}
            disabled={searchingRemote || !value || value.trim().length < 3}
            title={t("Search coordinates via OpenStreetMap")}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {searchingRemote ? "Finding…" : t("Find coords")}
            </span>
          </button>
        )}
      </div>

      {open && options.length > 0 && (
        <ul
          role="listbox"
          aria-label={t("{field} suggestions", { field: ariaLabel || label || t("Location") })}
          className={`absolute left-0 right-0 z-30 max-h-56 overflow-y-auto rounded-2xl bg-[#0E0E0E] py-1.5 shadow-windowLg ring-1 ring-white/10 ${
            dropdownDirection === "up" ? "bottom-full mb-1.5" : "mt-1.5"
          }`}
        >
          {options.map((opt, idx) => (
            <li key={`${opt.name}-${opt.lat}-${idx}`}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(opt.name);
                  if (onSelectLocation) {
                    onSelectLocation(opt);
                  }
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm hover:bg-sage/60"
              >
                <span className="font-medium text-charcoal">{opt.display_name}</span>
                <span className="shrink-0 font-mono text-[11px] text-muted">
                  {opt.source === "preset_campus"
                    ? t("Campus")
                    : opt.source === "preset_municipality"
                      ? t("Town")
                      : "OSM"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {helpText && !error && <p className="mt-1 text-xs text-muted">{helpText}</p>}
      {error && <p className="mt-1 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
