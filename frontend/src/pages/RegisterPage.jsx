import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Car, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { useI18n } from "../i18n/I18nContext";

export function RegisterPage() {
  const { t } = useI18n();
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [role, setRole] = useState("PASSENGER");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const isDriver = role === "DRIVER";
    setSubmitting(true);
    try {
      const user = await register({
        display_name: displayName.trim(),
        email: email.trim(),
        password,
        university: university.trim() || null,
        usual_departure_municipality: municipality.trim() || null,
        role,
        can_drive: isDriver,
        can_ride: !isDriver,
      });
      showToast(
        t("Account created as {role}. Welcome, {name}.", {
          role: isDriver ? t("Driver") : t("Passenger"),
          name: user.display_name,
        })
      );
      navigate(isDriver ? "/my-rides" : "/explore", { replace: true });
    } catch (err) {
      setError(err.message || t("Could not create account."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-14">
      <div className="window-shell p-6 sm:p-8">
        <h1 className="font-wide text-2xl font-semibold tracking-tight text-white">
          {t("Create your student account")}
        </h1>
        <p className="mt-1.5 text-sm text-white/45">
          {t(
            "Choose one profile role — Passenger or Driver. You cannot act as both at the same time."
          )}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl bg-red-400/10 p-3.5 text-sm text-red-200 ring-1 ring-red-400/25"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-white">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-white/80">
              {t("Display name")} <span className="text-[#F8C2D6]">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t("e.g. Amine Belkacem")}
              className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-white/80">
              {t("Email address")} <span className="text-[#F8C2D6]">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.dz"
              className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
            />
            <p className="mt-1 text-xs text-white/40">
              {t("Kept private on your account and never shown on public ride cards.")}
            </p>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-white/80">
              {t("Password")} <span className="text-[#F8C2D6]">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("Minimum 8 characters")}
              className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <LocationAutocomplete
              label={t("University or campus")}
              value={university}
              onChange={setUniversity}
              placeholder={t("e.g. USTHB — Bab Ezzouar")}
            />
            <LocationAutocomplete
              label={t("Usual departure town")}
              value={municipality}
              onChange={setMunicipality}
              placeholder={t("Optional (e.g. Rouiba)")}
            />
          </div>

          <fieldset className="window-row p-4">
            <legend className="px-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/45">
              {t("Account Role (Select one)")}
            </legend>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-left transition-all ${
                  role === "PASSENGER"
                    ? "bg-[#F8C2D6]/12 ring-1 ring-[#F8C2D6]/65"
                    : "bg-black/60 ring-1 ring-white/10 hover:ring-white/25"
                }`}
              >
                <input
                  type="radio"
                  name="account-role"
                  value="PASSENGER"
                  checked={role === "PASSENGER"}
                  onChange={() => setRole("PASSENGER")}
                  className="sr-only"
                />
                <span className="window-icon-badge mt-0.5 !h-7 !w-7">
                  <Users className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-sm font-semibold text-white">{t("Passenger")}</span>
                  <span className="block text-[11px] text-white/45">
                    {t("Search & request seats on campus trips")}
                  </span>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-left transition-all ${
                  role === "DRIVER"
                    ? "bg-[#F8C2D6]/12 ring-1 ring-[#F8C2D6]/65"
                    : "bg-black/60 ring-1 ring-white/10 hover:ring-white/25"
                }`}
              >
                <input
                  type="radio"
                  name="account-role"
                  value="DRIVER"
                  checked={role === "DRIVER"}
                  onChange={() => setRole("DRIVER")}
                  className="sr-only"
                />
                <span className="window-icon-badge mt-0.5 !h-7 !w-7">
                  <Car className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-sm font-semibold text-white">{t("Driver")}</span>
                  <span className="block text-[11px] text-white/45">
                    {t("Publish routes & approve passenger seats")}
                  </span>
                </div>
              </label>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={submitting}
            className="btn-press inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB] disabled:opacity-60"
          >
            {submitting ? t("Creating account…") : t("Create account")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-white/45">
          {t("Already registered?")}{" "}
          <Link to="/login" className="font-medium text-[#F8C2D6] hover:underline">
            {t("Sign in")}
          </Link>
        </p>
      </div>
    </div>
  );
}
