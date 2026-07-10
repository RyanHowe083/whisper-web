"use client";

import { useState } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { WhisperResponse, WhisperCreateRequest, FanIdentityResponse } from "@/lib/types/api";

interface WhisperComposerProps {
  creatorId: string;
  postId: string;
  onSent?: () => void;
}

export default function WhisperComposer({ creatorId, postId, onSent }: WhisperComposerProps) {
  const [message, setMessage] = useState("");
  const [identityMode, setIdentityMode] = useState("ANONYMOUS");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const MAX_LENGTH = 500;
  const needsIdentity = process.env.NODE_ENV === "development" && !getDevIdentity().userId;
  const remaining = MAX_LENGTH - message.length;
  const canSubmit = message.trim().length > 0 && message.length <= MAX_LENGTH && !submitting && !sent;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const userId = getDevIdentity().userId;
      if (userId && identityMode !== "ANONYMOUS") {
        await apiClient.post<FanIdentityResponse>("/api/fan/identity", { creatorId, mode: identityMode });
      }
      const body: WhisperCreateRequest = { postId, message: message.trim() };
      await apiClient.post<WhisperResponse>(`/api/creators/${encodeURIComponent(creatorId)}/whispers`, body);
      setSent(true);
      onSent?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send whisper.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div style={{ padding: "40px 28px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-lg)", textAlign: "center" }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>✓</div>
        <h3 style={{ fontSize: 20, fontWeight: 800, color: "var(--success)", marginBottom: 8, letterSpacing: "-.02em" }}>Whisper sent</h3>
        <p style={{ fontSize: 14, color: "var(--slate)", marginBottom: 28, lineHeight: 1.6 }}>
          The creator can see who sent it. Other fans cannot. If answered publicly, your identity stays hidden.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" as const }}>
          <Link href="/inbox" className="btn btn-primary btn-sm">View My Inbox</Link>
          <Link href={`/c/${encodeURIComponent(creatorId)}`} className="btn btn-secondary btn-sm">Back to Creator</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ overflow: "hidden" }}>
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--border)" }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--ink)", margin: 0, marginBottom: 4, letterSpacing: "-.02em" }}>Send a Whisper</h3>
        <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Private to the creator. Other fans cannot see this.</p>
      </div>

      <div style={{ padding: "20px 24px 24px" }}>
        {needsIdentity && (
          <div style={{ padding: "10px 14px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--warning)", marginBottom: 16 }}>
            Set an identity via Dev ID to send.
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <div className="field-label">Identity</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" as const }}>
            {([
              { value: "ANONYMOUS", label: "Anonymous", available: true },
              { value: "EPHEMERAL", label: "Ephemeral", available: false },
              { value: "REVEALED", label: "Revealed", available: false },
            ]).map((m) => (
              <button
                key={m.value}
                onClick={() => m.available && setIdentityMode(m.value)}
                disabled={!m.available}
                style={{
                  padding: "7px 14px",
                  border: identityMode === m.value ? "2px solid var(--purple)" : "1.5px solid var(--border)",
                  borderRadius: "var(--radius)",
                  background: identityMode === m.value ? "var(--soft-lavender)" : m.available ? "var(--surface)" : "var(--canvas)",
                  fontSize: 13,
                  fontWeight: identityMode === m.value ? 700 : 500,
                  cursor: m.available ? "pointer" : "not-allowed",
                  color: m.available ? (identityMode === m.value ? "var(--purple)" : "var(--ink)") : "var(--faint)",
                  opacity: m.available ? 1 : 0.5,
                  transition: "all var(--fast)",
                }}
              >
                {m.label}{!m.available && <span style={{ fontSize: 9, marginLeft: 4, color: "var(--faint)" }}>Soon</span>}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div style={{ padding: "10px 14px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 13, marginBottom: 12 }}>
            {error}
          </div>
        )}

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Write your whisper… only the creator will see it."
          className="field-textarea"
          style={{ marginBottom: 8 }}
        />
        <div style={{ textAlign: "right" as const, fontSize: 12, marginBottom: 16, color: remaining < 50 ? "var(--danger)" : remaining < 100 ? "var(--warning)" : "var(--faint)" }}>
          {remaining} remaining
        </div>

        <button onClick={handleSubmit} disabled={!canSubmit} className="btn btn-primary btn-full">
          {submitting ? "Sending…" : "Send Whisper"}
        </button>
      </div>
    </div>
  );
}
