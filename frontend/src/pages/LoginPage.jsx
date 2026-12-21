import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useI18n } from "../i18n/I18nContext";

export function LoginPage() {
  const { t } = useI18n();
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/explore";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(t("Welcome back, {name}.", { name: user.display_name }));
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || t("Sign-in failed. Check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("DemoUser123!");
    setError("");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="window-shell p-6 sm:p-8">
        <h1 className="font-wide text-2xl font-semibold tracking-tight text-white">
          {t("Sign in to CoVoitCampus")}
        </h1>
        <p className="mt-1.5 text-sm text-white/45">
          {t("Manage your campus rides, booking requests, and profile.")}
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
            <label htmlFor="login-email" className="block text-sm font-medium text-white/80">
              {t("Email address")}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.dz"
              className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-white/80">
              {t("Password")}
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 pr-11 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F8C2D6]/60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t("Hide password") : t("Show password")}
                className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/50 hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-press inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#F8C2D6] px-5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB] disabled:opacity-60"
          >
            {submitting ? t("Signing in…") : t("Sign in")}
          </button>
        </form>

        <div className="window-row mt-6 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-white">
            <KeyRound className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
            <span>{t("Demo accounts (development seed only)")}</span>
          </div>
          <p className="mt-1 text-xs text-white/45">
            {t("Click to fill fictional student credentials from the seeded demo database:")}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("yanis.driver@demo.covoitcampus.dz")}
              className="btn-press min-h-[38px] rounded-full bg-white/[0.05] px-3 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/[0.09]"
            >
              {t("Yanis (Driver)")}
            </button>
            <button
              type="button"
              onClick={() => fillDemo("sofiane.passenger@demo.covoitcampus.dz")}
              className="btn-press min-h-[38px] rounded-full bg-white/[0.05] px-3 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/[0.09]"
            >
              {t("Sofiane (Passenger)")}
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-white/45">
          {t("New to CoVoitCampus?")}{" "}
          <Link to="/register" className="font-medium text-[#F8C2D6] hover:underline">
            {t("Create an account")}
          </Link>
        </p>
      </div>
    </div>
  );
}
