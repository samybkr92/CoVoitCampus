import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import WindowFrame from "../components/WindowFrame";

export function LoginPage() {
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
      showToast(`Welcome back, ${user.display_name}.`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || "Sign-in failed. Check your credentials.");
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
    <div className="bg-architectural-grid mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-14">
      <WindowFrame title="Student Sign In" subtitle="Session access" bodyClassName="p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-charcoal">
          Sign in to CoVoitCampus
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Manage your campus rides, booking requests, and profile.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-panel border border-danger/35 bg-danger-soft p-3.5 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-charcoal">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-charcoal">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.dz"
              className="mt-1.5 min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-charcoal">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 pr-11 text-sm text-charcoal focus:border-campus focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-charcoal"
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
            className="btn-press inline-flex min-h-[46px] w-full items-center justify-center rounded-control bg-forest px-5 text-sm font-semibold text-onforest hover:bg-forest-hover disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-6 rounded-panel border border-border bg-elevated/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-charcoal">
            <KeyRound className="h-3.5 w-3.5 text-campus" aria-hidden="true" />
            <span>Demo accounts (development seed only)</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Click to fill fictional student credentials from the seeded demo database:
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("yanis.driver@demo.covoitcampus.dz")}
              className="btn-press min-h-[38px] rounded-control border border-border bg-surface px-2.5 text-xs font-medium text-charcoal hover:bg-sage/50"
            >
              Yanis (Driver)
            </button>
            <button
              type="button"
              onClick={() => fillDemo("sofiane.passenger@demo.covoitcampus.dz")}
              className="btn-press min-h-[38px] rounded-control border border-border bg-surface px-2.5 text-xs font-medium text-charcoal hover:bg-sage/50"
            >
              Sofiane (Passenger)
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-muted">
          New to CoVoitCampus?{" "}
          <Link to="/register" className="font-semibold text-campus hover:underline">
            Create an account
          </Link>
        </p>
      </WindowFrame>
    </div>
  );
}
