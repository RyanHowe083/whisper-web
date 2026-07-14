"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { PostResponse, WhisperResponse } from "@/lib/types/api";
import WhisperReplyCard from "@/components/creator/WhisperReplyCard";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import TimeDisplay from "@/components/TimeDisplay";
import MediaRenderer from "@/components/media/MediaRenderer";
import { getMediaType } from "@/lib/media";

export default function PostThreadPage() {
  const params = useParams<{ postId: string }>();
  const { postId } = params;

  const [post, setPost] = useState<PostResponse | null>(null);
  const [replies, setReplies] = useState<WhisperResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [postList, repliesData] = await Promise.all([
        apiClient.get<PostResponse[]>("/api/creator/posts"),
        apiClient.get<WhisperResponse[]>(`/api/creator/posts/${encodeURIComponent(postId)}/whispers`),
      ]);
      const found = postList.find((p) => p.id === postId) ?? null;
      setPost(found);
      setReplies(repliesData);
      if (!found) setError("Post not found.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load post thread.");
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleReplyUpdated = (updated: WhisperResponse) => {
    setReplies((prev) => prev.map((r) => r.id === updated.id ? updated : r));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "40px 24px" }}>
      <Link href="/creator/posts" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--muted)", fontWeight: 500, marginBottom: 24 }}>
        ← My Posts
      </Link>

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {post && (
        <div className="card" style={{ padding: "24px 28px", marginBottom: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <h1 style={{ fontSize: "clamp(18px,3vw,26px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.02em", margin: 0, flex: 1, paddingRight: 16 }}>{post.title}</h1>
            <span className={`chip ${post.published ? "chip-replied" : ""}`}>{post.published ? "Published" : "Draft"}</span>
          </div>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 14px", lineHeight: 1.6 }}>
            {post.content.slice(0, 300)}{post.content.length > 300 ? "…" : ""}
          </p>
          {post.mediaUrl && <MediaRenderer src={post.mediaUrl} type={getMediaType(post.mediaUrl)} alt={post.title} className="creator-post-media" fallbackLabel="Post media unavailable" />}
          <div style={{ fontSize: 12, color: "var(--faint)" }}>
            <TimeDisplay iso={post.createdAt} />
          </div>
        </div>
      )}

      <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: "var(--ink)", margin: 0, letterSpacing: "-.02em" }}>
          Replies{" "}
          <span style={{ color: "var(--muted)", fontWeight: 400, fontSize: 14 }}>({replies.length})</span>
        </h2>
      </div>

      {replies.length === 0 ? (
        <div className="card" style={{ padding: "40px 24px", textAlign: "center" as const }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>💬</div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 6 }}>No replies yet</h3>
          <p style={{ fontSize: 14, color: "var(--muted)" }}>People who visit this post can send you replies here.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {replies.map((r) => (
            <WhisperReplyCard key={r.id} whisper={r} onUpdated={handleReplyUpdated} />
          ))}
        </div>
      )}
    </div>
  );
}
