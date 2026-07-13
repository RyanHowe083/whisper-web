"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { PostResponse, WhisperResponse } from "@/lib/types/api";
import TimeDisplay from "@/components/TimeDisplay";
import StatusBadge from "@/components/StatusBadge";

function WhisperThread({ postId, creatorName, refreshKey }: { postId: string; creatorName: string; refreshKey: number }) {
  const [whispers, setWhispers] = useState<WhisperResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get<WhisperResponse[]>(`/api/fan/posts/${encodeURIComponent(postId)}/whispers`)
      .then(setWhispers)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [postId, refreshKey]);

  if (loading || whispers.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column" as const, gap: 8, marginTop: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".05em" }}>
        🔒 Your private conversation
      </div>
      {whispers.map((w) => (
        <div key={w.id} style={{ background: "var(--canvas)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "12px 14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 8 }}>
            <StatusBadge status={w.status} />
            <TimeDisplay iso={w.createdAt} />
          </div>
          <p style={{ fontSize: 14, color: "var(--slate)", margin: 0, lineHeight: 1.5 }}>{w.message}</p>
          {w.replyMessage && (
            <div style={{ marginTop: 10, padding: "10px 12px", background: "var(--signal-gradient)", borderRadius: "var(--radius-sm)", borderLeft: "3px solid var(--purple)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", marginBottom: 4 }}>{creatorName} replied</div>
              <p style={{ fontSize: 14, color: "var(--ink)", margin: 0, lineHeight: 1.5 }}>{w.replyMessage}</p>
            </div>
          )}
          {w.creatorReaction && (
            <div style={{ marginTop: 6, fontSize: 12, color: "var(--muted)" }}>Reacted: {w.creatorReaction}</div>
          )}
        </div>
      ))}
    </div>
  );
}

interface PostCardWithReplyProps {
  post: PostResponse;
  creatorId: string;
  creatorName: string;
  whispersEnabled: boolean;
}

export default function PostCardWithReply({ post, creatorId, creatorName, whispersEnabled }: PostCardWithReplyProps) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const identity = getDevIdentity();
  const isLoggedIn = !!identity.userId;

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post(`/api/creators/${encodeURIComponent(creatorId)}/whispers`, {
        postId: post.id,
        message: message.trim(),
      });
      setMessage("");
      setSent(true);
      setRefreshKey((k) => k + 1);
      setTimeout(() => setSent(false), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send.");
    } finally {
      setSubmitting(false);
    }
  }, [message, creatorId, post.id]);

  const PREVIEW_LENGTH = 280;
  const isLong = post.content.length > PREVIEW_LENGTH;

  return (
    <article className="card" style={{ overflow: "hidden" }}>
      <div style={{ padding: "22px 24px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, gap: 12 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: "var(--ink)", margin: 0, letterSpacing: "-.03em", lineHeight: 1.2, flex: 1 }}>
            {post.title}
          </h3>
          <span style={{ fontSize: 12, color: "var(--faint)", flexShrink: 0, paddingTop: 3 }}>
            <TimeDisplay iso={post.publishedAt ?? post.createdAt} />
          </span>
        </div>

        {post.mediaUrl && (
          <div style={{ marginBottom: 14, borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
            {post.mediaUrl.match(/\.(mp4|webm|mov|avi)(\?|$)/i) ? (
              <video src={post.mediaUrl} controls style={{ width: "100%", maxHeight: 320, display: "block", background: "#000" }} />
            ) : (
              <img src={post.mediaUrl} alt={post.title} className="public-profile-media" />
            )}
          </div>
        )}

        <div style={{ fontSize: 15, color: "var(--slate)", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
          {isLong && !expanded ? `${post.content.slice(0, PREVIEW_LENGTH)}…` : post.content}
        </div>
        {isLong && (
          <button
            onClick={() => setExpanded((e) => !e)}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--purple)", fontWeight: 600, padding: "4px 0 0", marginTop: 4 }}
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}

        {isLoggedIn && <WhisperThread postId={post.id} creatorName={creatorName} refreshKey={refreshKey} />}
      </div>

      {whispersEnabled && isLoggedIn && (
        <div style={{ borderTop: "1px solid var(--border)", padding: "14px 24px", background: "var(--canvas)" }}>
          {sent ? (
            <div style={{ fontSize: 14, color: "var(--success)", fontWeight: 600, textAlign: "center" as const, padding: "6px 0" }}>
              ✓ Reply sent
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
              <div style={{ flex: 1 }}>
                <fieldset style={{ border: 0, marginBottom: 10 }}>
                  <legend className="field-label">Audience</legend>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" className="btn btn-secondary btn-sm" disabled title="A public reply API is not available">Public · Everyone can see</button>
                    <button type="button" className="btn btn-primary btn-sm" aria-pressed="true">Just {creatorName} · Only {creatorName} sees it</button>
                  </div>
                </fieldset>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Reply to ${creatorName}…`}
                  className="field-textarea"
                  rows={2}
                  maxLength={2000}
                  style={{ resize: "none" as const, fontSize: 14 }}
                />
                <div style={{ marginTop: 7, color: "var(--faint)", fontSize: 12 }}>Sent anonymously by default. Public Answer permission is not yet supported by the backend contract.</div>
                {error && <div style={{ fontSize: 12, color: "var(--danger)", marginTop: 4 }}>{error}</div>}
              </div>
              <button
                type="submit"
                disabled={submitting || !message.trim()}
                className="btn btn-primary btn-sm"
                style={{ alignSelf: "flex-end", flexShrink: 0 }}
              >
                {submitting ? "…" : "Reply"}
              </button>
            </form>
          )}
        </div>
      )}

      {whispersEnabled && !isLoggedIn && (
        <div style={{ borderTop: "1px solid var(--border)", padding: "12px 24px", background: "var(--canvas)", fontSize: 13, color: "var(--muted)", textAlign: "center" as const }}>
          Set an identity to reply to {creatorName}
        </div>
      )}

      {!whispersEnabled && (
        <div style={{ borderTop: "1px solid var(--border)", padding: "10px 24px", background: "var(--canvas)", fontSize: 12, color: "var(--faint)", textAlign: "center" as const }}>
          {creatorName} is not accepting replies right now.
        </div>
      )}
    </article>
  );
}

