"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse } from "@/lib/types/api";
import TimeDisplay from "@/components/TimeDisplay";
import AvatarDisplay from "@/components/AvatarDisplay";

const REACTION_LABELS: Record<string, string> = { LIKE: "Like", LOVE: "Love", THANKS: "Thanks", LAUGH: "Funny", WOW: "Surprised" };
const REACTIONS = ["LIKE", "LOVE", "THANKS", "LAUGH", "WOW"] as const;

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    CREATED: { label: "New", cls: "chip chip-new" },
    REPLIED: { label: "Replied", cls: "chip chip-replied" },
    STITCHED: { label: "Featured", cls: "chip chip-public" },
    EXPIRED: { label: "Expired", cls: "chip" },
  };
  const s = map[status] ?? { label: status, cls: "chip" };
  return <span className={s.cls} style={{ fontSize: 10 }}>{s.label}</span>;
}

export function StitchModal({ whisper, onComplete, onClose }: { whisper: WhisperResponse; onComplete: () => void; onClose: () => void }) {
  const [publicPrompt, setPublicPrompt] = useState("");
  const [publicResponse, setPublicResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!publicPrompt.trim() || !publicResponse.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post(`/api/creator/whispers/${encodeURIComponent(whisper.id)}/stitch`, {
        publicPrompt: publicPrompt.trim(),
        publicResponse: publicResponse.trim(),
      });
      onComplete();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to feature reply.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
      <div style={{ background: "var(--surface)", borderRadius: "var(--radius-lg)", padding: 28, maxWidth: 520, width: "100%", boxShadow: "var(--shadow-lg)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>Feature publicly</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--muted)", lineHeight: 1 }}>×</button>
        </div>
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16, lineHeight: 1.5 }}>
          Rephrase this private message as a public question and post your answer. The sender&apos;s identity is never revealed.
        </p>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Public question</label>
          <textarea value={publicPrompt} onChange={(e) => setPublicPrompt(e.target.value)} rows={3} className="field-textarea" placeholder="Write a public-safe summary without names or identifying details." />
        </div>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Your public answer</label>
          <textarea value={publicResponse} onChange={(e) => setPublicResponse(e.target.value)} rows={4} className="field-textarea" placeholder="Your public response…" />
        </div>
        {error && <div style={{ fontSize: 13, color: "var(--danger)", marginBottom: 12 }}>{error}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={handleSubmit} disabled={submitting || !publicPrompt.trim() || !publicResponse.trim()} className="btn btn-primary btn-sm">
            {submitting ? "Publishing…" : "Publish"}
          </button>
          <button onClick={onClose} className="btn btn-secondary btn-sm">Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function WhisperReplyCard({ whisper: initial, onUpdated }: { whisper: WhisperResponse; onUpdated: (w: WhisperResponse) => void }) {
  const [whisper, setWhisper] = useState(initial);
  const [showReply, setShowReply] = useState(false);
  const [showStitch, setShowStitch] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [reactLoading, setReactLoading] = useState(false);

  const canReply = whisper.status !== "EXPIRED" && whisper.status !== "STITCHED" && whisper.status !== "REPLIED";
  const canReact = whisper.status !== "EXPIRED";
  const canStitch = whisper.status !== "STITCHED" && whisper.status !== "EXPIRED";

  const handleReply = async () => {
    if (!replyText.trim() || replyLoading) return;
    setReplyLoading(true);
    setReplyError(null);
    try {
      const updated = await apiClient.post<WhisperResponse>(`/api/creator/whispers/${whisper.id}/reply`, { message: replyText.trim() });
      setWhisper(updated);
      onUpdated(updated);
      setShowReply(false);
      setReplyText("");
    } catch (err) {
      setReplyError(err instanceof ApiError ? err.message : "Failed to send reply.");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleReact = async (reaction: string) => {
    if (!canReact || reactLoading) return;
    setReactLoading(true);
    try {
      const updated = await apiClient.post<WhisperResponse>(`/api/creator/whispers/${whisper.id}/react`, { reaction });
      setWhisper(updated);
      onUpdated(updated);
    } catch { } finally {
      setReactLoading(false);
    }
  };

  const handleStitchComplete = () => {
    const updated = { ...whisper, status: "STITCHED" };
    setWhisper(updated);
    onUpdated(updated);
    setShowStitch(false);
  };

  return (
    <>
      {showStitch && (
        <StitchModal whisper={whisper} onComplete={handleStitchComplete} onClose={() => setShowStitch(false)} />
      )}
      <div className="card" style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AvatarDisplay
              name={whisper.fanDisplayName ?? "?"}
              avatarUrl={whisper.fanAvatarUrl}
              size={34}
              borderRadius="var(--radius-sm)"
            />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>
                {whisper.fanDisplayName ?? <span style={{ color: "var(--muted)", fontStyle: "italic" }}>Anonymous</span>}
              </div>
              <TimeDisplay iso={whisper.createdAt} />
            </div>
          </div>
          <StatusPill status={whisper.status} />
        </div>

        <p style={{ fontSize: 14, color: "var(--slate)", margin: "0 0 14px", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{whisper.message}</p>

        {whisper.replyMessage && (
          <div style={{ marginBottom: 14, padding: "10px 14px", background: "var(--signal-gradient)", borderRadius: "var(--radius-sm)", borderLeft: "3px solid var(--purple)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", marginBottom: 4 }}>Your reply</div>
            <p style={{ fontSize: 13, color: "var(--ink)", margin: 0, lineHeight: 1.5 }}>{whisper.replyMessage}</p>
          </div>
        )}

        {whisper.status === "STITCHED" && (
          <div style={{ marginBottom: 14, padding: "8px 12px", background: "var(--soft-lavender)", borderRadius: "var(--radius-sm)", fontSize: 12, color: "var(--deep-violet)", fontWeight: 600 }}>
            Featured as a Public Answer.
          </div>
        )}

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          {canReact && (
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" as const, marginBottom: 10 }}>
              {REACTIONS.map((r) => (
                <button
                  key={r}
                  onClick={() => handleReact(r)}
                  disabled={reactLoading}
                  style={{
                    padding: "4px 10px", border: whisper.creatorReaction === r ? "1.5px solid var(--purple)" : "1.5px solid var(--border)",
                    borderRadius: "var(--radius-pill)", background: whisper.creatorReaction === r ? "var(--soft-lavender)" : "var(--surface)",
                    cursor: "pointer", fontSize: 13, color: whisper.creatorReaction === r ? "var(--purple)" : "var(--slate)",
                    fontWeight: whisper.creatorReaction === r ? 700 : 400, transition: "all var(--fast)",
                  }}
                  title={r}
                >
                  {REACTION_LABELS[r]}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" as const, alignItems: "center" }}>
            {canReply && !showReply && (
              <button onClick={() => setShowReply(true)} className="btn btn-secondary btn-sm">Reply privately</button>
            )}
            {canStitch && (
              <button onClick={() => setShowStitch(true)} className="btn btn-ghost btn-sm" style={{ fontSize: 12 }}>Create Public Answer</button>
            )}
          </div>

          {showReply && (
            <div style={{ marginTop: 12 }}>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={3}
                placeholder="Write a reply…"
                className="field-textarea"
                autoFocus
              />
              {replyError && <div style={{ fontSize: 12, color: "var(--danger)", marginBottom: 6 }}>{replyError}</div>}
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button onClick={handleReply} disabled={replyLoading || !replyText.trim()} className="btn btn-primary btn-sm">
                  {replyLoading ? "Sending…" : "Send reply"}
                </button>
                <button onClick={() => { setShowReply(false); setReplyText(""); setReplyError(null); }} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}




