"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import { setAuthState } from "@/lib/identity/auth";
import type { AuthResponse } from "@/lib/types/api";

export default function CreatorOnboardingPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [tagline, setTagline] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post<AuthResponse>("/api/auth/become-creator", {
        displayName,
        bio: bio || undefined,
        tagline: tagline || undefined,
      });
      setAuthState(res.token, res.userId, res.creatorId, res.role);
      router.push("/creator/inbox");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create creator profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "calc(100vh - var(--nav-height))", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ width: "100%", maxWidth: 480 }}>
        <div style={{ textAlign: "center" as const, marginBottom: 32 }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: "var(--purple)", letterSpacing: "-.05em", marginBottom: 8 }}>whisper</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>Set Up Your Creator Profile</h1>
          <p style={{ fontSize: 14, color: "var(--muted)" }}>This is how fans will see you. You can update it anytime.</p>
        </div>
        {error && (
          <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="card-surface" style={{ padding: "28px 24px", display: "flex", flexDirection: "column" as const, gap: 18 }}>
          <div>
            <label className="field-label">Display Name <span style={{ color: "var(--danger)" }}>*</span></label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              maxLength={100}
              className="field-input"
              placeholder="Your public creator name"
            />
          </div>
          <div>
            <label className="field-label">Tagline <span style={{ fontWeight: 400, color: "var(--faint)" }}>(optional)</span></label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              maxLength={200}
              className="field-input"
              placeholder="One line that describes what you do"
            />
          </div>
          <div>
            <label className="field-label">Bio <span style={{ fontWeight: 400, color: "var(--faint)" }}>(optional)</span></label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={500}
              rows={3}
              className="field-input"
              placeholder="Tell fans a bit about yourself"
              style={{ resize: "vertical" as const }}
            />
          </div>
          <button type="submit" disabled={loading || !displayName.trim()} className="btn btn-primary btn-full" style={{ marginTop: 4 }}>
            {loading ? "Creating profile…" : "Create Creator Profile"}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: 13, color: "var(--faint)", textAlign: "center" as const }}>
          Changed your mind?{" "}
          <button onClick={() => router.push("/home")} style={{ background: "none", border: "none", color: "var(--purple)", fontWeight: 600, cursor: "pointer", fontSize: 13 }}>
            Continue as Fan
          </button>
        </p>
      </div>
    </div>
  );
}

