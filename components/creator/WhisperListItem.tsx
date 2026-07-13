"use client";

import type { WhisperResponse } from "@/lib/types/api";
import StatusBadge from "@/components/StatusBadge";
import TimeDisplay from "@/components/TimeDisplay";

interface WhisperListItemProps {
  whisper: WhisperResponse;
  selected: boolean;
  onSelect: (whisper: WhisperResponse) => void;
}

export default function WhisperListItem({
  whisper,
  selected,
  onSelect,
}: WhisperListItemProps) {
  const preview =
    whisper.message.length > 110
      ? whisper.message.slice(0, 110) + "…"
      : whisper.message;

  const isNew = whisper.status === "CREATED";

  return (
    <button
      onClick={() => onSelect(whisper)}
      style={{
        display: "block",
        width: "100%",
        textAlign: "left" as const,
        padding: "16px 20px",
        border: "none",
        borderBottom: "1px solid var(--border)",
        borderLeft: selected ? "3px solid var(--purple)" : isNew ? "3px solid var(--info)" : "3px solid transparent",
        background: selected ? "var(--soft-lavender)" : "var(--surface)",
        cursor: "pointer",
        transition: "background var(--fast)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8 }}>
        <StatusBadge status={whisper.status} />
        <TimeDisplay iso={whisper.createdAt} />
      </div>
      <p
        style={{
          fontSize: 14,
          color: isNew ? "var(--ink)" : "var(--slate)",
          margin: 0,
          lineHeight: 1.5,
          fontWeight: isNew ? 600 : 400,
        }}
      >
        {preview}
      </p>
      {(whisper.creatorReaction || whisper.replyMessage || whisper.status === "STITCHED") && (
        <div style={{ display: "flex", gap: 10, marginTop: 8, fontSize: 11, color: "var(--faint)" }}>
          {whisper.creatorReaction && <span>Reacted</span>}
          {whisper.replyMessage && <span>Replied</span>}
          {whisper.status === "STITCHED" && <span>Public Answer</span>}
        </div>
      )}
    </button>
  );
}
