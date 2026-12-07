import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import WindowFrame from "../components/WindowFrame";

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [canDrive, setCanDrive] = useState(true);
  const [canRide, setCanRide] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!canDrive && !canRide) {
      setError("Select at least one capability: Driver, Passenger, or both.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await register({
        display_name: displayName.trim(),
        email: email.trim(),
        password,
        university: university.trim() || null,
        usual_departure_municipality: municipality.trim() || null,
        can_drive: canDrive,
        can_ride: canRide,
      });
      showToast(`Account created. Welcome, ${user.display_name}.`);
      navigate("/explore", { replace: true });
    } catch (err) {
      setError(err.message || "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-architectural-grid mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-12">
      <WindowFrame title="Student Registration" subtitle="New profile" bodyClassName="p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-charcoal">
          Create your student account
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          You can act as a driver, a passenger, or both—and update your preferences anytime.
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
            <label htmlFor="reg-name" className="block text-sm font-medium text-charcoal">
              Display name <span className="text-danger">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Amine Belkacem"
              className="mt-1.5 min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-charcoal">
              Email address <span className="text-danger">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.dz"
              className="mt-1.5 min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
            />
            <p className="mt-1 text-xs text-muted">
              Kept private on your account and never shown on public ride cards.
            </p>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-charcoal">
              Password <span className="text-danger">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1.5 min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <LocationAutocomplete
              label="University or campus"
              value={university}
              onChange={setUniversity}
              placeholder="e.g. USTHB — Bab Ezzouar"
            />
            <LocationAutocomplete
              label="Usual departure town"
              value={municipality}
              onChange={setMunicipality}
              placeholder="Optional (e.g. Rouiba)"
            />
          </div>

          <fieldset className="rounded-panel border border-border bg-elevated/60 p-3.5">
            <legend className="px-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-muted">
              Capabilities
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium text-charcoal">
                <input
                  type="checkbox"
                  checked={canRide}
                  onChange={(e) => setCanRide(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-campus"
                />
                Request seats (Passenger)
              </label>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium text-charcoal">
                <input
                  type="checkbox"
                  checked={canDrive}
                  onChange={(e) => setCanDrive(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-campus"
                />
                Offer rides (Driver)
              </label>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={submitting}
            className="btn-press inline-flex min-h-[46px] w-full items-center justify-center rounded-control bg-forest px-5 text-sm font-semibold text-onforest hover:bg-forest-hover disabled:opacity-60"
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-campus hover:underline">
            Sign in
          </Link>
        </p>
      </WindowFrame>
    </div>
  );
}
