"use client";

import { useEffect, useState, useCallback } from "react";
import type { CreatorProfileResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import AvatarDisplay from "@/components/AvatarDisplay";
import SafetySettings from "@/components/creator/SafetySettings";
import { logout } from "@/lib/identity/auth";

export default function CreatorProfilePage() {
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [tagline, setTagline] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [topics, setTopics] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [togglingWhispers, setTogglingWhispers] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    if (!window.confirm("Sign out of Afterglow?")) return;
    setSigningOut(true);
    try {
      await logout();
      window.location.replace("/login");
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Sign out could not be completed.");
      setSigningOut(false);
    }
  };

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
      setProfile(data);
      setDisplayName(data.displayName);
      setBio(data.bio ?? "");
      setTagline(data.tagline ?? "");
      setAvatarUrl(data.avatarUrl ?? "");
      setCoverImageUrl(data.coverImageUrl ?? "");
      setTopics(data.topics ?? "");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  if (loading) return <LoadingSpinner />;

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const updated = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", {
        displayName: displayName.trim(),
        bio: bio.trim() || null,
        tagline: tagline.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
        topics: topics.trim() || null,
      });
      setProfile(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleWhispers = async () => {
    if (!profile) return;
    setTogglingWhispers(true);
    try {
      const updated = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", {
        displayName: profile.displayName,
        bio: profile.bio ?? null,
        tagline: profile.tagline ?? null,
        avatarUrl: profile.avatarUrl ?? null,
        coverImageUrl: profile.coverImageUrl ?? null,
        topics: profile.topics ?? null,
        whispersEnabled: !profile.whispersEnabled,
      });
      setProfile(updated);
    } catch {
    } finally {
      setTogglingWhispers(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)",
    fontSize: 14,
    fontFamily: "inherit",
    background: "var(--surface)",
    color: "var(--ink)",
    outline: "none",
  };

  const fieldLabel = {
    display: "block",
    marginBottom: 6,
    fontWeight: 600,
    fontSize: 11,
    color: "var(--muted)",
    textTransform: "uppercase" as const,
    letterSpacing: ".05em",
  };

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Settings</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Your profile and reply preferences.</p>
      </div>

      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchProfile} /></div>}

      {profile && (
        <div style={{ maxWidth: 560, display: "flex", flexDirection: "column" as const, gap: 20 }}>
          <section className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
              <AvatarDisplay
                name={displayName || profile.displayName}
                avatarUrl={avatarUrl || profile.avatarUrl}
                size={56}
                borderRadius="var(--radius)"
              />
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--ink)", margin: 0, letterSpacing: "-.02em" }}>
                  {displayName || profile.displayName}
                </h2>
                {tagline && (
                  <p style={{ fontSize: 12, color: "var(--purple)", fontWeight: 600, margin: "2px 0 0" }}>{tagline}</p>
                )}
                {profile.verified && (
                  <span className="chip chip-replied" style={{ marginTop: 4, display: "inline-flex" }}>Verified</span>
                )}
              </div>
            </div>
            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column" as const, gap: 18 }}>
              <div>
                <label style={fieldLabel}>Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={100}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={fieldLabel}>Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  maxLength={200}
                  placeholder="A short description shown under your name"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={fieldLabel}>Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Tell others about yourself"
                  style={{ ...inputStyle, resize: "vertical" as const, lineHeight: 1.5 }}
                />
              </div>
              <div>
                <label style={fieldLabel}>Interests / Topics</label>
                <input
                  type="text"
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                  maxLength={500}
                  placeholder="e.g. guitars, music, jazz, cooking"
                  style={inputStyle}
                />
                <p style={{ fontSize: 11, color: "var(--faint)", margin: "4px 0 0", lineHeight: 1.4 }}>
                  Comma-separated. Used to suggest your posts to people with similar interests.
                </p>
              </div>
              <div>
                <label style={fieldLabel}>Avatar URL</label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  maxLength={500}
                  placeholder="https://…"
                  style={{ ...inputStyle, fontFamily: "monospace", fontSize: 12 }}
                />
              </div>
              <div>
                <label style={fieldLabel}>Cover Image URL</label>
                <input
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  maxLength={500}
                  placeholder="https://…"
                  style={{ ...inputStyle, fontFamily: "monospace", fontSize: 12 }}
                />
              </div>

              {saveError && (
                <div style={{ padding: "10px 12px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--danger)" }}>
                  {saveError}
                </div>
              )}
              {saved && (
                <div style={{ padding: "10px 12px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--success)", fontWeight: 600 }}>
                  ✓ Profile saved
                </div>
              )}

              <button
                onClick={handleSave}
                disabled={saving || !displayName.trim()}
                style={{
                  alignSelf: "flex-start",
                  background: saving || !displayName.trim() ? "var(--border)" : "var(--cta-gradient)",
                  color: saving || !displayName.trim() ? "var(--muted)" : "#fff",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 22px",
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: saving || !displayName.trim() ? "not-allowed" : "pointer",
                }}
              >
                {saving ? "Saving…" : "Save Profile"}
              </button>
            </div>
          </section>

          <section className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 24px", borderBottom: "1px solid var(--border)" }}>
              <h2 style={{ fontSize: 16, fontWeight: 750, color: "var(--ink)", margin: 0 }}>Reply Settings</h2>
            </div>
            <div style={{ padding: "20px 24px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Accept private replies</div>
                  <div style={{ fontSize: 13, color: "var(--muted)" }}>Allow people to send you private replies on your posts</div>
                </div>
                <button
                  onClick={handleToggleWhispers}
                  disabled={togglingWhispers}
                  style={{
                    flexShrink: 0,
                    padding: "8px 18px",
                    border: "1.5px solid",
                    borderColor: profile.whispersEnabled ? "var(--success)" : "var(--border-strong)",
                    borderRadius: "var(--radius-pill)",
                    background: profile.whispersEnabled ? "var(--success-soft)" : "var(--canvas)",
                    color: profile.whispersEnabled ? "var(--success)" : "var(--slate)",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: togglingWhispers ? "not-allowed" : "pointer",
                    opacity: togglingWhispers ? 0.6 : 1,
                    transition: "all var(--fast)",
                  }}
                >
                  {profile.whispersEnabled ? "● On" : "● Off"}
                </button>
              </div>
            </div>
          </section>

          <SafetySettings />

          <section className="card-surface" style={{ padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div><h2 style={{ fontSize: 16, margin: 0 }}>Account</h2><p style={{ color: "var(--muted)", margin: "6px 0 0" }}>End this session and return to sign in.</p></div>
            <button className="btn btn-danger" type="button" disabled={signingOut} onClick={() => void signOut()}>{signingOut ? "Signing out…" : "Sign out"}</button>
          </section>

          <div className="privacy-notice">
            Public Answers never reveal who sent the original private message.
          </div>
        </div>
      )}
    </div>
  );
}
