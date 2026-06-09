"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { CreatorProfileResponse, PostResponse } from "@/lib/types/api";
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
            {post && creator?.whispersEnabled && (
              <div>
                <div className="privacy-notice" style={{ marginBottom: 16 }}>
                  🔒 Only <strong style={{ margin: "0 3px" }}>{creator.displayName}</strong> will see your Whisper. Your identity is always your choice.
                </div>
                <WhisperComposer creatorId={creatorId} postId={postId} />
              </div>
            )}

            {post && creator && !creator.whispersEnabled && (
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
