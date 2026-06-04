"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse } from "@/lib/types/api";

const REACTIONS = ["LIKE", "LOVE", "THANKS", "LAUGH", "WOW"] as const;
const REACTION_EMOJI: Record<string, string> = {
  LIKE: "👍",
  LOVE: "❤️",
  THANKS: "🙏",
  LAUGH: "😂",
  WOW: "😮",
};

interface ReactionPickerProps {
  whisper: WhisperResponse;
  onUpdated: (w: WhisperResponse) => void;
}

export default function ReactionPicker({ whisper, onUpdated }: ReactionPickerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canReact = whisper.status !== "EXPIRED";

  const handleReact = async (reaction: string) => {
    if (!canReact || loading) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await apiClient.post<WhisperResponse>(
        `/api/creator/whispers/${whisper.id}/react`,
        { reaction }
      );
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to react");
    } finally {
      setLoading(false);
    }
  };

  if (!canReact) return null;

  return (
    <div style={{ marginTop: "var(--space-lg)" }}>
      <div style={{ fontSize: "var(--font-xs)", fontWeight: 600, color: "var(--color-text-muted)", marginBottom: "var(--space-sm)", textTransform: "uppercase" }}>
        React
      </div>
      <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap" }}>
        {REACTIONS.map((r) => (
          <button
            key={r}
            onClick={() => handleReact(r)}
            disabled={loading}
            style={{
              padding: "var(--space-xs) var(--space-md)",
              border: whisper.creatorReaction === r ? "2px solid var(--color-primary)" : "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              background: whisper.creatorReaction === r ? "var(--color-primary-light)" : "var(--color-surface)",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "var(--font-base)",
              fontWeight: whisper.creatorReaction === r ? 700 : 400,
            }}
          >
            {REACTION_EMOJI[r]} {r}
          </button>
        ))}
      </div>
      {error && <div style={{ marginTop: "var(--space-sm)", fontSize: "var(--font-xs)", color: "var(--color-error)" }}>{error}</div>}
    </div>
  );
}

