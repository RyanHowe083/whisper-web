"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { WhisperResponse, WhisperCreateRequest, FanIdentityResponse } from "@/lib/types/api";

const IDENTITY_MODES = [
  { value: "ANONYMOUS", label: "Anonymous", description: "No identity stored" },
  { value: "EPHEMERAL", label: "Ephemeral", description: "Consistent handle for this creator" },
  { value: "REVEALED", label: "Revealed", description: "Your identity is known to the creator" },
];

interface WhisperComposerProps {
  creatorId: string;
  postId: string;
}

export default function WhisperComposer({ creatorId, postId }: WhisperComposerProps) {
  const [message, setMessage] = useState("");
  const [identityMode, setIdentityMode] = useState("ANONYMOUS");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const MAX_LENGTH = 500;
  const needsIdentity = process.env.NODE_ENV === "development" && !getDevIdentity().userId;
  const canSubmit = message.trim().length > 0 && message.length <= MAX_LENGTH && !submitting && !sent;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const userId = getDevIdentity().userId;
      if (userId && identityMode !== "ANONYMOUS") {
        await apiClient.post<FanIdentityResponse>("/api/fan/identity", {
          creatorId,
          mode: identityMode,
        });
      }
      const body: WhisperCreateRequest = { postId, message: message.trim() };
      await apiClient.post<WhisperResponse>(`/api/creators/${encodeURIComponent(creatorId)}/whispers`, body);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send whisper.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div style={{ padding: "var(--space-xl)", background: "var(--color-success-light)", border: "1px solid var(--color-success-border)", borderRadius: "var(--radius-lg)", textAlign: "center" }}>
        <p style={{ fontSize: "var(--font-md)", color: "var(--color-success)", fontWeight: 600, margin: 0, marginBottom: "var(--space-sm)" }}>
          Whisper sent.
        </p>
        <a href="/inbox" style={{ fontSize: "var(--font-base)", color: "var(--color-primary)", fontWeight: 500 }}>
          View your inbox →
        </a>
      </div>
    );
  }

  return (
    <div style={{ padding: "var(--space-xl)", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-lg)" }}>
      <h3 style={{ fontSize: "var(--font-lg)", fontWeight: 700, color: "var(--color-text)", margin: 0, marginBottom: "var(--space-sm)" }}>
        Send a Whisper
      </h3>
      <p style={{ fontSize: "var(--font-sm)", color: "var(--color-text-faint)", margin: 0, marginBottom: "var(--space-xl)", lineHeight: "var(--line-normal)" }}>
        Only the creator will see this.
      </p>

      {needsIdentity && (
        <div style={{ padding: "var(--space-md) var(--space-lg)", background: "var(--color-warn-light)", border: "1px solid var(--color-warn-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-base)", color: "var(--color-warn)", marginBottom: "var(--space-lg)" }}>
          Set an X-User-Id via the 🔧 Dev ID panel before sending.
        </div>
      )}

      <div style={{ marginBottom: "var(--space-lg)" }}>
        <div style={{ fontSize: "var(--font-xs)", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", marginBottom: "var(--space-sm)" }}>Identity</div>
        <div style={{ display: "flex", gap: "var(--space-sm)" }}>
          {IDENTITY_MODES.map((m) => (
            <button
              key={m.value}
              onClick={() => setIdentityMode(m.value)}
              title={m.description}
              style={{
                flex: 1,
                padding: "var(--space-sm)",
                border: identityMode === m.value ? "2px solid var(--color-primary)" : "1px solid var(--color-border)",
                borderRadius: "var(--radius-md)",
                background: identityMode === m.value ? "var(--color-primary-light)" : "var(--color-surface)",
                fontSize: "var(--font-sm)",
                fontWeight: identityMode === m.value ? 700 : 400,
                cursor: "pointer",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p style={{ fontSize: "var(--font-xs)", color: "var(--color-text-faint)", margin: "var(--space-xs) 0 0" }}>
          {IDENTITY_MODES.find((m) => m.value === identityMode)?.description}
        </p>
      </div>

      {error && (
        <div style={{ padding: "var(--space-sm) var(--space-md)", background: "var(--color-error-light, #fee2e2)", border: "1px solid var(--color-error-border, #fca5a5)", borderRadius: "var(--radius-md)", color: "var(--color-error, #dc2626)", fontSize: "var(--font-base)", marginBottom: "var(--space-md)" }}>
          {error}
        </div>
      )}

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={4}
        placeholder="Write your whisper..."
        style={{ width: "100%", padding: "var(--space-sm) var(--space-md)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-md)", lineHeight: "var(--line-normal)", resize: "vertical", marginBottom: "var(--space-xs)" }}
      />
      <div style={{ textAlign: "right", fontSize: "var(--font-xs)", marginBottom: "var(--space-lg)", color: message.length > MAX_LENGTH ? "#dc2626" : message.length > 450 ? "#d97706" : "var(--color-text-faint)" }}>
        {message.length}/{MAX_LENGTH}
      </div>

      <button
        onClick={handleSubmit}
        disabled={!canSubmit}
        style={{ width: "100%", padding: "var(--space-sm) var(--space-lg)", background: canSubmit ? "var(--color-primary)" : "var(--color-border)", color: canSubmit ? "#fff" : "var(--color-text-faint)", border: "none", borderRadius: "var(--radius-md)", fontSize: "var(--font-md)", fontWeight: 600, cursor: canSubmit ? "pointer" : "not-allowed" }}
      >
        {submitting ? "Sending…" : "Send Whisper"}
      </button>
    </div>
  );
}

