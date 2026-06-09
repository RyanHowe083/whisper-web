"use client";

import { useState } from "react";
import type { WhisperResponse } from "@/lib/types/api";
import StatusBadge from "@/components/StatusBadge";
import TimeDisplay from "@/components/TimeDisplay";
import StitchForm from "@/components/creator/StitchForm";
import ReactionPicker from "@/components/creator/ReactionPicker";
import ReplyForm from "@/components/creator/ReplyForm";
import ModerationActions from "@/components/creator/ModerationActions";

interface WhisperDetailProps {
  whisper: WhisperResponse;
  onStitchComplete: (whisperId: string) => void;
  onBack: () => void;
}

export default function WhisperDetail({
  whisper: initialWhisper,
  onStitchComplete,
  onBack,
}: WhisperDetailProps) {
  const [whisper, setWhisper] = useState(initialWhisper);
  const [showStitchForm, setShowStitchForm] = useState(false);

  const canStitch = whisper.status !== "STITCHED";

  return (
    <div style={{ padding: "20px 24px", height: "100%", maxWidth: 600 }}>
      <button onClick={onBack} className="btn btn-ghost btn-sm" style={{ marginBottom: 18, padding: "6px 0" }}>
        ← Back
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <StatusBadge status={whisper.status} />
        <TimeDisplay iso={whisper.createdAt} />
      </div>

      <div className="card-private" style={{ padding: "16px 18px", marginBottom: 20 }}>
        <div className="label-micro" style={{ marginBottom: 8 }}>Private Whisper</div>
        <p style={{ fontSize: 16, color: "var(--ink)", lineHeight: 1.65, margin: 0 }}>{whisper.message}</p>
      </div>

      {whisper.creatorReaction && (
        <div style={{ padding: "10px 14px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius)", marginBottom: 12, fontSize: 13, color: "var(--warning)" }}>
          Reacted: {whisper.creatorReaction}
        </div>
      )}

      {whisper.replyMessage && (
        <div style={{ padding: "14px 16px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius)", marginBottom: 12 }}>
          <div className="label-micro" style={{ marginBottom: 6 }}>Private Reply</div>
          <p style={{ fontSize: 14, color: "var(--ink)", margin: 0, lineHeight: 1.55 }}>{whisper.replyMessage}</p>
          {whisper.repliedAt && <div style={{ marginTop: 6 }}><TimeDisplay iso={whisper.repliedAt} /></div>}
        </div>
      )}

      {whisper.status === "STITCHED" && (
        <div style={{ padding: "10px 14px", background: "var(--soft-lavender)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius)", marginBottom: 12, fontSize: 13, color: "var(--deep-violet)", fontWeight: 600 }}>
          ✂ Stitched into a public answer.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column" as const, gap: 16, marginTop: 20, alignItems: "flex-start" }}>
        <div style={{ width: "100%" }}><ReactionPicker whisper={whisper} onUpdated={setWhisper} /></div>
        <div style={{ width: "100%" }}><ReplyForm whisper={whisper} onUpdated={setWhisper} /></div>

        {canStitch && !showStitchForm && (
          <button onClick={() => setShowStitchForm(true)} className="btn btn-primary">
            ✂ Stitch into Public Answer
          </button>
        )}

        {showStitchForm && (
          <div className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)" }}>Stitch Public Answer</div>
            </div>
            <div style={{ padding: "16px 18px" }}>
              <StitchForm
                whisperId={whisper.id}
                originalMessage={whisper.message}
                onComplete={() => { setShowStitchForm(false); onStitchComplete(whisper.id); }}
                onCancel={() => setShowStitchForm(false)}
              />
            </div>
          </div>
        )}

        <ModerationActions whisperId={whisper.id} fanIdentityId={whisper.fanIdentityId} />
      </div>
    </div>
  );
}
