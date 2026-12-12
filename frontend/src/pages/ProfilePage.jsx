import { useState } from "react";
import { AlertCircle, Car, Eye, Lock, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { LocationAutocomplete } from "../components/LocationAutocomplete";
import { getInitials } from "../lib/format";
import WindowFrame from "../components/WindowFrame";
import { useI18n } from "../i18n/I18nContext";

export function ProfilePage() {
  const { t } = useI18n();
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [university, setUniversity] = useState(user?.university || "");
  const [municipality, setMunicipality] = useState(user?.usual_departure_municipality || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [role, setRole] = useState(user?.can_drive && !user?.can_ride ? "DRIVER" : "PASSENGER");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const isDriver = role === "DRIVER";
    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        university: university.trim() || null,
        usual_departure_municipality: municipality.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        bio: bio.trim() || null,
        role,
        can_drive: isDriver,
        can_ride: !isDriver,
      });
      showToast(t("Profile updated."));
    } catch (err) {
      setError(err.message || t("Could not update profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 lg:px-8">
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName || t("Profile avatar")}
            className="h-14 w-14 rounded-full object-cover ring-1 ring-white/15"
          />
        ) : (
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#1A1A1A] font-wide text-lg font-semibold text-[#F8C2D6]">
            {getInitials(displayName || user?.display_name)}
          </span>
        )}
        <div>
          <h1 className="font-wide text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            {t("Your student profile")}
          </h1>
          <p className="mt-1 text-sm text-white/45">
            {t("Manage your public campus identity and active profile role (Driver or Passenger).")}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl bg-red-400/10 p-4 text-sm text-red-200 ring-1 ring-red-400/25"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-white">{error}</span>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="min-w-0 space-y-6 lg:col-span-8">
          <WindowFrame title={t("Public student card")} subtitle={t("Visible on rides")}>
            <div className="flex items-center gap-2 text-xs font-medium text-[#F8C2D6]">
              <Eye className="h-4 w-4" aria-hidden="true" />
              <h2>{t("Public profile (visible to other CoVoitCampus students)")}</h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-medium text-white/80">
                  {t("Display name")} <span className="text-[#F8C2D6]">*</span>
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-[#F8C2D6]/60"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <LocationAutocomplete
                  label={t("University / Academic hub")}
                  value={university}
                  onChange={setUniversity}
                  placeholder={t("e.g. USTHB — Bab Ezzouar")}
                />
                <LocationAutocomplete
                  label={t("Usual departure municipality")}
                  value={municipality}
                  onChange={setMunicipality}
                  placeholder={t("Optional (e.g. Rouiba)")}
                />
              </div>

              <div>
                <label htmlFor="prof-avatar" className="block text-sm font-medium text-white/80">
                  {t("External avatar URL (optional)")}
                </label>
                <input
                  id="prof-avatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
                />
                <p className="mt-1 text-xs text-white/40">
                  {t("Uses an external image link (no file uploads stored on ephemeral hosting).")}
                </p>
              </div>

              <div>
                <label htmlFor="prof-bio" className="block text-sm font-medium text-white/80">
                  {t("Short bio (optional)")}
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={400}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t("Department, study year, or preferred commute habits")}
                  className="mt-1.5 w-full rounded-xl bg-[#090909] px-3.5 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-[#F8C2D6]/60"
                />
              </div>

              <fieldset className="window-row p-4">
                <legend className="px-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/45">
                  {t("Active profile role (Exclusive)")}
                </legend>
                <p className="mt-1 text-xs text-white/45">
                  {t(
                    "You can act as either a Passenger or a Driver at any given time—never both simultaneously. Cancel open trips or bookings before switching roles."
                  )}
                </p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl p-3 transition-all ${
                      role === "PASSENGER"
                        ? "bg-[#F8C2D6]/12 ring-1 ring-[#F8C2D6]/65"
                        : "bg-black/60 ring-1 ring-white/10 hover:ring-white/25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="profile-role"
                      value="PASSENGER"
                      checked={role === "PASSENGER"}
                      onChange={() => setRole("PASSENGER")}
                      className="sr-only"
                    />
                    <span className="window-icon-badge !h-7 !w-7">
                      <Users className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="block text-sm font-semibold text-white">
                        {t("Passenger")}
                      </span>
                      <span className="block text-[11px] text-white/45">
                        {t("Request seats only")}
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl p-3 transition-all ${
                      role === "DRIVER"
                        ? "bg-[#F8C2D6]/12 ring-1 ring-[#F8C2D6]/65"
                        : "bg-black/60 ring-1 ring-white/10 hover:ring-white/25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="profile-role"
                      value="DRIVER"
                      checked={role === "DRIVER"}
                      onChange={() => setRole("DRIVER")}
                      className="sr-only"
                    />
                    <span className="window-icon-badge !h-7 !w-7">
                      <Car className="h-3.5 w-3.5 text-[#F8C2D6]" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="block text-sm font-semibold text-white">{t("Driver")}</span>
                      <span className="block text-[11px] text-white/45">
                        {t("Publish rides only")}
                      </span>
                    </div>
                  </label>
                </div>
              </fieldset>
            </div>

            <div className="mt-5 flex justify-end border-t border-white/[0.06] pt-4">
              <button
                type="submit"
                disabled={saving}
                className="btn-press inline-flex min-h-[44px] items-center rounded-full bg-[#F8C2D6] px-6 text-sm font-semibold text-[#0B0B0B] hover:bg-[#FCE0EB] disabled:opacity-60"
              >
                {saving ? "Saving…" : t("Save profile changes")}
              </button>
            </div>
          </WindowFrame>
        </form>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <WindowFrame title={t("Private account")} subtitle={t("Hidden from rides")}>
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <Lock className="h-4 w-4 text-[#F8C2D6]" aria-hidden="true" />
              <h2>{t("Private account details")}</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/45">
              {t(
                "Only visible to you. Your email address is never returned on public profiles or ride listings."
              )}
            </p>
            <div className="window-row mt-4 p-3.5">
              <p className="font-mono text-[11px] text-white/45">{t("Signed-in email")}</p>
              <p className="mt-0.5 break-all text-sm font-medium text-white">{user?.email}</p>
            </div>
            <div className="window-row mt-3 p-3.5">
              <p className="font-mono text-[11px] text-white/45">{t("Active account role")}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F8C2D6]">
                {role === "DRIVER" ? t("Driver") : t("Passenger")}
              </p>
            </div>
          </WindowFrame>
        </aside>
      </div>
    </div>
  );
}
