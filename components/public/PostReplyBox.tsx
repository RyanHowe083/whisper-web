"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse } from "@/lib/types/api";

interface Props {
  creatorId: string;
  postId: string;
  creatorName: string;
  onSent?: () => void;
}

export default function PostReplyBox({ creatorId, postId, creatorName, onSent }: Props) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post<WhisperResponse>(`/api/creators/${encodeURIComponent(creatorId)}/whispers`, {
        postId,
        message: message.trim(),
      });
      setMessage("");
      setSent(true);
      onSent?.();
      setTimeout(() => setSent(false), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card" style={{ padding: "20px" }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", marginBottom: 4 }}>
        🔒 Send a private reply to {creatorName}
      </div>
      <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 14px", lineHeight: 1.5 }}>
        Only {creatorName} sees this. Other people cannot see your reply.
      </p>
      {sent ? (
        <div style={{ padding: "12px 16px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius)", color: "var(--success)", fontSize: 14, textAlign: "center" }}>
          ✓ Reply sent!
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your private reply…"
            className="field-textarea"
            rows={4}
            maxLength={2000}
            required
          />
          {error && <div style={{ fontSize: 12, color: "var(--danger)" }}>{error}</div>}
          <button type="submit" disabled={submitting || !message.trim()} className="btn btn-primary btn-sm">
            {submitting ? "Sending…" : "Send Reply"}
          </button>
        </form>
      )}
    </div>
  );
}

