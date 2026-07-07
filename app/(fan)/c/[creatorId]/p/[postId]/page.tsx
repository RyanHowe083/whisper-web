"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { CreatorProfileResponse, PostResponse, FanCircleResponse, CircleResponseItem } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import WhisperComposer from "@/components/public/WhisperComposer";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

export default function PostDetailPage() {
  const params = useParams<{ creatorId: string; postId: string }>();
  const { creatorId, postId } = params;

  const [creator, setCreator] = useState<CreatorProfileResponse | null>(null);
  const [post, setPost] = useState<PostResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [circles, setCircles] = useState<FanCircleResponse[]>([]);
  const [mode, setMode] = useState<"whisper" | "circle">("whisper");
  const [selectedCircleId, setSelectedCircleId] = useState<string>("");
  const [circleMessage, setCircleMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [creatorData, postsData] = await Promise.all([
        apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(creatorId)}`),
        apiClient.get<PostResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/posts`),
      ]);
      setCreator(creatorData);
      const found = postsData.find((p) => p.id === postId) ?? null;
      setPost(found);
      if (!found) setError("Post not found.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load post.");
    } finally {
      setLoading(false);
    }
  }, [creatorId, postId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    apiClient.get<FanCircleResponse[]>("/api/fan/circles")
      .then((data) => {
        const forCreator = data.filter((c) => c.creatorId === creatorId && c.active);
        setCircles(forCreator);
        if (forCreator.length > 0) setSelectedCircleId(forCreator[0].circleId);
      })
      .catch(() => {});
  }, [creatorId]);

  const handleCircleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCircleId || !circleMessage.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiClient.post<CircleResponseItem>(`/api/fan/circles/${selectedCircleId}/responses`, {
        postId,
        message: circleMessage.trim(),
      });
      setSubmitted(true);
      setCircleMessage("");
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Failed to submit.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: "var(--content-wide)", margin: "0 auto", padding: "40px 24px" }}>
      <Link href={`/c/${encodeURIComponent(creatorId)}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--muted)", fontWeight: 500, marginBottom: 28 }}>
        ← {creator?.displayName ?? "Creator"}
      </Link>

      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchData} /></div>}

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 28 }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(280px,380px)", gap: 28, alignItems: "start" }}>
          <div>
            {creator && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                <div style={{ width: 36, height: 36, borderRadius: "var(--radius-sm)", background: "var(--cta-gradient)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
                  {initials(creator.displayName)}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{creator.displayName}</div>
                  {creator.whispersEnabled && <div style={{ fontSize: 12, color: "var(--success)" }}>Accepting whispers</div>}
                </div>
              </div>
            )}

            {post && (
              <article className="card" style={{ padding: "28px", marginBottom: 20 }}>
                <h1 style={{ fontSize: "clamp(22px,3vw,32px)", fontWeight: 800, color: "var(--ink)", marginBottom: 16, letterSpacing: "-.03em", lineHeight: 1.2 }}>
                  {post.title}
                </h1>
                {post.mediaUrl && (
                  <div style={{ marginBottom: 20, borderRadius: "var(--radius)", overflow: "hidden" }}>
                    {post.mediaUrl.match(/\.(mp4|webm|mov|avi)(\?|$)/i) ? (
                      <video
                        src={post.mediaUrl}
                        controls
                        style={{ width: "100%", maxHeight: 480, display: "block", background: "#000" }}
                      />
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.title}
                        style={{ width: "100%", maxHeight: 480, objectFit: "contain", display: "block", background: "var(--canvas)" }}
                      />
                    )}
                  </div>
                )}
                <div style={{ fontSize: 15, color: "var(--slate)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                  {post.content}
                </div>
                <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)", fontSize: 12, color: "var(--faint)" }}>
                  {new Date(post.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                </div>
              </article>
            )}
          </div>

          <div style={{ position: "sticky", top: "calc(var(--nav-height) + 20px)" }}>
            {post && (creator?.whispersEnabled || circles.length > 0) && (
              <div>
                {circles.length > 0 && (
                  <div style={{ display: "flex", gap: 0, marginBottom: 16, border: "1px solid var(--border)", borderRadius: "var(--radius)", overflow: "hidden" }}>
                    <button
                      onClick={() => setMode("whisper")}
                      style={{
                        flex: 1, padding: "8px 12px", fontSize: 13, fontWeight: 600,
                        background: mode === "whisper" ? "var(--ink)" : "transparent",
                        color: mode === "whisper" ? "#fff" : "var(--muted)",
                        border: "none", cursor: "pointer",
                      }}
                    >
                      🔒 Whisper
                    </button>
                    <button
                      onClick={() => setMode("circle")}
                      style={{
                        flex: 1, padding: "8px 12px", fontSize: 13, fontWeight: 600,
                        background: mode === "circle" ? "var(--purple)" : "transparent",
                        color: mode === "circle" ? "#fff" : "var(--muted)",
                        border: "none", cursor: "pointer",
                      }}
                    >
                      ⭕ Circle Response
                    </button>
                  </div>
                )}

                {mode === "whisper" && creator?.whispersEnabled && (
                  <div>
                    <div className="privacy-notice" style={{ marginBottom: 16 }}>
                      🔒 Only <strong style={{ margin: "0 3px" }}>{creator.displayName}</strong> will see your Whisper. Your identity is always your choice.
                    </div>
                    <WhisperComposer creatorId={creatorId} postId={postId} />
                  </div>
                )}

                {mode === "circle" && circles.length > 0 && (
                  <div className="card" style={{ padding: "20px" }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", marginBottom: 12 }}>Circle Response</div>
                    <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16, lineHeight: 1.5 }}>
                      Visible to all members of the selected Circle.
                    </p>
                    {submitted ? (
                      <div style={{ padding: "16px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius)", color: "var(--success)", fontSize: 14, textAlign: "center" as const }}>
                        ✓ Response submitted to the Circle.
                        <button onClick={() => setSubmitted(false)} style={{ display: "block", margin: "8px auto 0", fontSize: 12, color: "var(--muted)", background: "none", border: "none", cursor: "pointer" }}>
                          Send another
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleCircleSubmit} style={{ display: "flex", flexDirection: "column" as const, gap: 12 }}>
                        {circles.length > 1 && (
                          <select
                            value={selectedCircleId}
                            onChange={(e) => setSelectedCircleId(e.target.value)}
                            className="field-input"
                            style={{ fontSize: 13 }}
                          >
                            {circles.map((c) => (
                              <option key={c.circleId} value={c.circleId}>{c.name}</option>
                            ))}
                          </select>
                        )}
                        <textarea
                          value={circleMessage}
                          onChange={(e) => setCircleMessage(e.target.value)}
                          placeholder="Share with your Circle…"
                          className="field-textarea"
                          rows={4}
                          maxLength={2000}
                          required
                        />
                        {submitError && <div style={{ fontSize: 13, color: "var(--danger)" }}>{submitError}</div>}
                        <button type="submit" disabled={submitting || !circleMessage.trim()} className="btn btn-primary">
                          {submitting ? "Sending…" : "Send to Circle"}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {post && creator && !creator.whispersEnabled && mode === "whisper" && circles.length === 0 && (
                  <div style={{ padding: "20px 24px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius-lg)", fontSize: 14, color: "var(--warning)", textAlign: "center" as const }}>
                    {creator.displayName} is not accepting whispers right now.
                  </div>
                )}
              </div>
            )}

            {post && creator && !creator.whispersEnabled && circles.length === 0 && (
              <div style={{ padding: "20px 24px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius-lg)", fontSize: 14, color: "var(--warning)", textAlign: "center" as const }}>
                {creator.displayName} is not accepting whispers right now.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
