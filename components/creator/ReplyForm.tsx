"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse } from "@/lib/types/api";

interface ReplyFormProps {
  whisper: WhisperResponse;
  onUpdated: (w: WhisperResponse) => void;
}

export default function ReplyForm({ whisper, onUpdated }: ReplyFormProps) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canReply =
    whisper.status !== "EXPIRED" &&
    whisper.status !== "STITCHED" &&
    whisper.status !== "REPLIED";

  if (!canReply) return null;

  const handleSubmit = async () => {
    if (!message.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await apiClient.post<WhisperResponse>(
        `/api/creator/whispers/${whisper.id}/reply`,
        { message: message.trim() }
      );
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send reply");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: "var(--space-lg)" }}>
      <div style={{ fontSize: "var(--font-xs)", fontWeight: 600, color: "var(--color-text-muted)", marginBottom: "var(--space-sm)", textTransform: "uppercase" }}>
        Private Reply
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        placeholder="Write a private reply…"
        style={{
          width: "100%",
          padding: "var(--space-sm) var(--space-md)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)",
          fontSize: "var(--font-base)",
          resize: "vertical",
          marginBottom: "var(--space-sm)",
        }}
      />
      {error && <div style={{ fontSize: "var(--font-xs)", color: "var(--color-error)", marginBottom: "var(--space-sm)" }}>{error}</div>}
      <button
        onClick={handleSubmit}
        disabled={!message.trim() || loading}
        style={{
          padding: "var(--space-sm) var(--space-lg)",
          background: message.trim() && !loading ? "var(--color-primary)" : "var(--color-border)",
          color: message.trim() && !loading ? "#fff" : "var(--color-text-faint)",
          border: "none",
          borderRadius: "var(--radius-md)",
          fontSize: "var(--font-base)",
          fontWeight: 600,
          cursor: message.trim() && !loading ? "pointer" : "not-allowed",
        }}
      >
        {loading ? "Sending…" : "Send Reply"}
      </button>
    </div>
  );
}

