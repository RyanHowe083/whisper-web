"use client";

import { useEffect, useState, useCallback } from "react";
import type { CreatorProfileResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import AvatarDisplay from "@/components/AvatarDisplay";

export default function CreatorProfilePage() {
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
      setProfile(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Settings</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Your creator profile and whisper preferences.</p>
      </div>

      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchProfile} /></div>}

      {profile && (
        <div style={{ maxWidth: 560, display: "flex", flexDirection: "column" as const, gap: 20 }}>
          <section className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
              <AvatarDisplay
                name={profile.displayName}
                avatarUrl={profile.avatarUrl}
                size={56}
                borderRadius="var(--radius)"
              />
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--ink)", margin: 0, letterSpacing: "-.02em" }}>{profile.displayName}</h2>
                {profile.tagline && (
                  <p style={{ fontSize: 12, color: "var(--purple)", fontWeight: 600, margin: "2px 0 0" }}>{profile.tagline}</p>
                )}
                {profile.verified && (
                  <span className="chip chip-replied" style={{ marginTop: 4, display: "inline-flex" }}>Verified</span>
                )}
              </div>
            </div>
            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column" as const, gap: 18 }}>
              <div>
                <div className="field-label">Display Name</div>
                <div style={{ fontSize: 15, color: "var(--ink)", fontWeight: 500, padding: "10px 12px", background: "var(--canvas)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>{profile.displayName}</div>
              </div>
              {profile.bio && (
                <div>
                  <div className="field-label">Bio</div>
                  <div style={{ fontSize: 14, color: "var(--slate)", lineHeight: 1.6, padding: "10px 12px", background: "var(--canvas)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>{profile.bio}</div>
                </div>
              )}
              <div>
                <div className="field-label">Avatar URL</div>
                <div style={{ fontSize: 13, color: "var(--slate)", fontFamily: "monospace", padding: "8px 12px", background: "var(--canvas)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", wordBreak: "break-all" as const }}>
                  {profile.avatarUrl || <span style={{ color: "var(--faint)" }}>Not set</span>}
                </div>
              </div>
              <div>
                <div className="field-label">Cover Image URL</div>
                <div style={{ fontSize: 13, color: "var(--slate)", fontFamily: "monospace", padding: "8px 12px", background: "var(--canvas)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", wordBreak: "break-all" as const }}>
                  {profile.coverImageUrl || <span style={{ color: "var(--faint)" }}>Not set</span>}
                </div>
              </div>
              <div style={{ padding: "10px 12px", background: "var(--soft-lavender)", borderRadius: "var(--radius-sm)", fontSize: 12, color: "var(--purple)", fontWeight: 500 }}>
                Profile editing coming in a future update.
              </div>
            </div>
          </section>

          <section className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 24px", borderBottom: "1px solid var(--border)" }}>
              <h2 style={{ fontSize: 16, fontWeight: 750, color: "var(--ink)", margin: 0 }}>Whisper Settings</h2>
            </div>
            <div style={{ padding: "20px 24px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Accept whispers</div>
                  <div style={{ fontSize: 13, color: "var(--muted)" }}>Allow fans to send you private whispers</div>
                </div>
                <span className={profile.whispersEnabled ? "chip chip-replied" : "chip"} style={{ flexShrink: 0 }}>
                  {profile.whispersEnabled ? "● On" : "● Off"}
                </span>
              </div>
              <div style={{ padding: "10px 12px", background: "var(--soft-lavender)", borderRadius: "var(--radius-sm)", fontSize: 12, color: "var(--purple)", fontWeight: 500 }}>
                Toggle coming in a future update.
              </div>
            </div>
          </section>

          <div className="privacy-notice">
            🎭 Stitched public answers never reveal who asked.
          </div>
        </div>
      )}
    </div>
  );
}
