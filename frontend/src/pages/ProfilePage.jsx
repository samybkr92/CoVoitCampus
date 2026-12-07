import { useState } from "react";
import { AlertCircle, Eye, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { getInitials } from "../lib/format";
import WindowFrame from "../components/WindowFrame";

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [university, setUniversity] = useState(user?.university || "");
  const [municipality, setMunicipality] = useState(user?.usual_departure_municipality || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [canDrive, setCanDrive] = useState(Boolean(user?.can_drive));
  const [canRide, setCanRide] = useState(Boolean(user?.can_ride));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!canDrive && !canRide) {
      setError("Keep at least one role active: Driver or Passenger.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        university: university.trim() || null,
        usual_departure_municipality: municipality.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        bio: bio.trim() || null,
        can_drive: canDrive,
        can_ride: canRide,
      });
      showToast("Profile updated.");
    } catch (err) {
      setError(err.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName || "Profile avatar"}
            className="h-14 w-14 rounded-full border border-border object-cover"
          />
        ) : (
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-sage font-heading text-lg font-bold text-forest dark:text-campus">
            {getInitials(displayName || user?.display_name)}
          </span>
        )}
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
            Your student profile
          </h1>
          <p className="text-sm text-muted">
            Manage what fellow students see on rides and keep private account data separate.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-panel border border-danger/35 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-charcoal">{error}</span>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="min-w-0 space-y-6 lg:col-span-8">
          <WindowFrame title="Public Student Card" subtitle="Visible on rides">
            <div className="flex items-center gap-2 text-sm font-semibold text-forest dark:text-campus">
              <Eye className="h-4 w-4" aria-hidden="true" />
              <h2>Public profile (visible to other CoVoitCampus students)</h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-medium text-charcoal">
                  Display name <span className="text-danger">*</span>
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <LocationAutocomplete
                  label="University / Academic hub"
                  value={university}
                  onChange={setUniversity}
                  placeholder="e.g. USTHB — Bab Ezzouar"
                />
                <LocationAutocomplete
                  label="Usual departure municipality"
                  value={municipality}
                  onChange={setMunicipality}
                  placeholder="Optional (e.g. Rouiba)"
                />
              </div>

              <div>
                <label htmlFor="prof-avatar" className="block text-sm font-medium text-charcoal">
                  External avatar URL (optional)
                </label>
                <input
                  id="prof-avatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="mt-1.5 min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
                />
                <p className="mt-1 text-xs text-muted">
                  Uses an external image link (no file uploads stored on ephemeral hosting).
                </p>
              </div>

              <div>
                <label htmlFor="prof-bio" className="block text-sm font-medium text-charcoal">
                  Short bio (optional)
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={400}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Department, study year, or preferred commute habits"
                  className="mt-1.5 w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-charcoal focus:border-campus focus:outline-none"
                />
              </div>

              <fieldset className="rounded-panel border border-border bg-elevated/60 p-4">
                <legend className="px-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Active capabilities
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium text-charcoal">
                    <input
                      type="checkbox"
                      checked={canRide}
                      onChange={(e) => setCanRide(e.target.checked)}
                      className="h-4 w-4 rounded border-border text-forest"
                    />
                    Passenger (request seats)
                  </label>
                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium text-charcoal">
                    <input
                      type="checkbox"
                      checked={canDrive}
                      onChange={(e) => setCanDrive(e.target.checked)}
                      className="h-4 w-4 rounded border-border text-forest"
                    />
                    Driver (publish rides)
                  </label>
                </div>
              </fieldset>
            </div>

            <div className="mt-5 flex justify-end border-t border-border pt-4">
              <button
                type="submit"
                disabled={saving}
                className="btn-press inline-flex min-h-[44px] items-center rounded-control bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-hover disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save profile changes"}
              </button>
            </div>
          </WindowFrame>
        </form>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <WindowFrame title="Private Account" subtitle="Hidden from rides">
            <div className="flex items-center gap-2 text-sm font-semibold text-charcoal">
              <Lock className="h-4 w-4 text-campus" aria-hidden="true" />
              <h2>Private account details</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Only visible to you. Your email address is never returned on public profiles or ride
              listings.
            </p>
            <div className="mt-4 rounded-panel border border-border bg-elevated/70 p-3.5">
              <p className="font-mono text-[11px] text-muted">Signed-in email</p>
              <p className="mt-0.5 break-all text-sm font-medium text-charcoal">{user?.email}</p>
            </div>
          </WindowFrame>
        </aside>
      </div>
    </div>
  );
}
