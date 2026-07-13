"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse } from "@/lib/types/api";

const REACTIONS = ["LIKE", "LOVE", "THANKS", "LAUGH", "WOW"] as const;
const REACTION_LABELS: Record<string, string> = {
  LIKE: "Like",
  LOVE: "Love",
  THANKS: "Thanks",
  LAUGH: "Funny",
  WOW: "Surprised",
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
    <div>
      <div className="label-micro" style={{ marginBottom: 8 }}>React</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" as const }}>
        {REACTIONS.map((r) => (
          <button
            key={r}
            onClick={() => handleReact(r)}
            disabled={loading}
            style={{
              padding: "6px 12px",
              border: whisper.creatorReaction === r ? "2px solid var(--purple)" : "1.5px solid var(--border)",
              borderRadius: "var(--radius)",
              background: whisper.creatorReaction === r ? "var(--soft-lavender)" : "var(--surface)",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: 13,
              fontWeight: whisper.creatorReaction === r ? 700 : 500,
              color: whisper.creatorReaction === r ? "var(--purple)" : "var(--slate)",
              transition: "all var(--fast)",
            }}
          >
            {REACTION_LABELS[r]}
          </button>
        ))}
      </div>
      {error && <div style={{ marginTop: 6, fontSize: 12, color: "var(--danger)" }}>{error}</div>}
    </div>
  );
}

