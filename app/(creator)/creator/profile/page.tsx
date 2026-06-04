"use client";

import { useEffect, useState, useCallback } from "react";
import type { CreatorProfileResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

export default function CreatorProfilePage() {
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [nameVal, setNameVal] = useState("");
  const [bioVal, setBioVal] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
      setProfile(data);
      setNameVal(data.displayName);
      setBioVal(data.bio ?? "");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", {
        displayName: nameVal.trim() || profile.displayName,
        bio: bioVal,
        whispersEnabled: profile.whispersEnabled,
      });
      setProfile(updated);
      setEditingName(false);
      setEditingBio(false);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleWhispers = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", {
        displayName: profile.displayName,
        bio: profile.bio ?? "",
        whispersEnabled: !profile.whispersEnabled,
      });
      setProfile(updated);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <h1 style={{ fontSize: "var(--font-2xl)", fontWeight: 700, color: "var(--color-text)", marginBottom: "var(--space-xl)" }}>
        Creator Profile
      </h1>

      {error && <ErrorBanner message={error} onRetry={fetchProfile} />}
      {saveError && <div style={{ marginBottom: "var(--space-lg)", padding: "var(--space-md)", background: "var(--color-error-light, #fee2e2)", borderRadius: "var(--radius-md)", color: "var(--color-error, #dc2626)", fontSize: "var(--font-base)" }}>{saveError}</div>}

      {profile && (
        <div style={{ border: "1px solid var(--color-border)", borderRadius: "var(--radius-lg)", background: "var(--color-surface)", overflow: "hidden" }}>
          <div style={{ padding: "var(--space-xl)", borderBottom: "1px solid var(--color-border-light)" }}>
            <label style={{ display: "block", fontSize: "var(--font-xs)", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", marginBottom: "var(--space-sm)" }}>Display Name</label>
            {editingName ? (
              <input
                type="text"
                value={nameVal}
                onChange={(e) => setNameVal(e.target.value)}
                style={{ width: "100%", padding: "var(--space-sm)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-lg)", fontWeight: 700 }}
                autoFocus
              />
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "var(--space-md)" }}>
                <span style={{ fontSize: "var(--font-lg)", fontWeight: 700, color: "var(--color-text)" }}>{profile.displayName}</span>
                <button onClick={() => setEditingName(true)} style={{ background: "none", border: "none", color: "var(--color-primary)", cursor: "pointer", fontSize: "var(--font-sm)" }}>Edit</button>
              </div>
            )}
          </div>

          <div style={{ padding: "var(--space-xl)", borderBottom: "1px solid var(--color-border-light)" }}>
            <label style={{ display: "block", fontSize: "var(--font-xs)", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", marginBottom: "var(--space-sm)" }}>Bio</label>
            {editingBio ? (
              <textarea
                value={bioVal}
                onChange={(e) => setBioVal(e.target.value)}
                rows={4}
                style={{ width: "100%", padding: "var(--space-sm)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-base)", resize: "vertical" }}
                autoFocus
              />
            ) : (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-md)" }}>
                <span style={{ fontSize: "var(--font-base)", color: "var(--color-text-secondary)", flex: 1, lineHeight: "var(--line-relaxed)" }}>{profile.bio || "No bio yet."}</span>
                <button onClick={() => setEditingBio(true)} style={{ background: "none", border: "none", color: "var(--color-primary)", cursor: "pointer", fontSize: "var(--font-sm)", flexShrink: 0 }}>Edit</button>
              </div>
            )}
          </div>

          <div style={{ padding: "var(--space-xl)", borderBottom: "1px solid var(--color-border-light)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: "var(--font-base)", fontWeight: 600, color: "var(--color-text)", marginBottom: "var(--space-xs)" }}>Accept Whispers</div>
              <div style={{ fontSize: "var(--font-sm)", color: "var(--color-text-muted)" }}>Fans can send whispers when enabled.</div>
            </div>
            <button
              onClick={handleToggleWhispers}
              disabled={saving}
              style={{
                padding: "var(--space-sm) var(--space-lg)",
                fontWeight: 600,
                fontSize: "var(--font-sm)",
                border: "none",
                borderRadius: "var(--radius-md)",
                cursor: saving ? "not-allowed" : "pointer",
                background: profile.whispersEnabled ? "var(--color-success)" : "var(--color-border)",
                color: profile.whispersEnabled ? "#fff" : "var(--color-text-faint)",
              }}
            >
              {profile.whispersEnabled ? "Enabled" : "Disabled"}
            </button>
          </div>

          {(editingName || editingBio) && (
            <div style={{ padding: "var(--space-lg)", display: "flex", gap: "var(--space-md)" }}>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{ padding: "var(--space-sm) var(--space-xl)", background: "var(--color-primary)", color: "#fff", border: "none", borderRadius: "var(--radius-md)", fontWeight: 600, fontSize: "var(--font-base)", cursor: saving ? "not-allowed" : "pointer" }}
              >
                {saving ? "Saving…" : "Save"}
              </button>
              <button
                onClick={() => { setEditingName(false); setEditingBio(false); setNameVal(profile.displayName); setBioVal(profile.bio ?? ""); }}
                style={{ padding: "var(--space-sm) var(--space-xl)", background: "none", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-base)", cursor: "pointer" }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

