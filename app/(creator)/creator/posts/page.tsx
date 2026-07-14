"use client";

import { useEffect, useState, useCallback } from "react";
import type { PostResponse, WhisperResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import PostComposer from "@/components/creator/PostComposer";
import WhisperReplyCard from "@/components/creator/WhisperReplyCard";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";
import MediaRenderer from "@/components/media/MediaRenderer";
import { getMediaType } from "@/lib/media";

function PostWithReplies({ post, onTogglePublish }: { post: PostResponse; onTogglePublish: (e: React.MouseEvent, post: PostResponse) => void }) {
  const [replies, setReplies] = useState<WhisperResponse[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(true);

  useEffect(() => {
    apiClient.get<WhisperResponse[]>(`/api/creator/posts/${encodeURIComponent(post.id)}/whispers`)
      .then(setReplies)
      .catch(() => setReplies([]))
      .finally(() => setLoadingReplies(false));
  }, [post.id]);

  const handleReplyUpdated = (updated: WhisperResponse) => {
    setReplies((prev) => prev.map((r) => r.id === updated.id ? updated : r));
  };

  return (
    <div className="card-surface" style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" as const }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0, letterSpacing: "-.02em" }}>{post.title}</h3>
            <span className={post.published ? "chip chip-replied" : "chip"}>{post.published ? "Published" : "Draft"}</span>
          </div>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0, lineHeight: 1.55, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
            {post.content}
          </p>
          {post.mediaUrl && <MediaRenderer src={post.mediaUrl} type={getMediaType(post.mediaUrl)} alt={post.title} className="creator-post-media" fallbackLabel="Post media unavailable" />}
        </div>
        <div style={{ display: "flex", flexDirection: "column" as const, alignItems: "flex-end", gap: 8, flexShrink: 0 }}>
          <TimeDisplay iso={post.createdAt} />
          <button
            onClick={(e) => onTogglePublish(e, post)}
            className={`btn btn-sm ${post.published ? "btn-ghost" : "btn-secondary"}`}
            style={{ color: post.published ? "var(--danger)" : "var(--success)" }}
          >
            {post.published ? "Unpublish" : "Publish"}
          </button>
        </div>
      </div>

      <div style={{ marginTop: 20, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", marginBottom: 12 }}>
          💬 Replies{" "}
          <span style={{ color: "var(--muted)", fontWeight: 400 }}>({loadingReplies ? "…" : replies.length})</span>
        </div>

        {loadingReplies ? (
          <div style={{ padding: "12px 0", fontSize: 13, color: "var(--muted)" }}>Loading replies…</div>
        ) : replies.length === 0 ? (
          <div style={{ padding: "12px 0", fontSize: 13, color: "var(--faint)" }}>No replies yet.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {replies.map((r) => (
              <WhisperReplyCard key={r.id} whisper={r} onUpdated={handleReplyUpdated} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CreatorPostsPage() {
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showComposer, setShowComposer] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<PostResponse[]>("/api/creator/posts");
      setPosts(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load posts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handlePostCreated = (post: PostResponse) => {
    setPosts((prev) => [post, ...prev.filter((item) => item.id !== post.id)]);
    if (post.published) setShowComposer(false);
  };

  const handleTogglePublish = async (e: React.MouseEvent, post: PostResponse) => {
    e.stopPropagation();
    const path = post.published
      ? `/api/creator/posts/${post.id}/unpublish`
      : `/api/creator/posts/${post.id}/publish`;
    try {
      const updated = await apiClient.patch<PostResponse>(path);
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update post.");
    }
  };

  if (loading) return <LoadingSpinner />;

  const published = posts.filter((p) => p.published).length;

  return (
    <div className="studio-page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, gap: 16, flexWrap: "wrap" as const }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Posts</h1>
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            {posts.length} post{posts.length !== 1 ? "s" : ""}
            {published > 0 && ` · ${published} published`}
          </p>
        </div>
        {!showComposer && (
          <button onClick={() => setShowComposer(true)} className="btn btn-primary">
            + New Post
          </button>
        )}
      </div>

      {showComposer && (
        <div style={{ marginBottom: 28 }}>
          <PostComposer onCreated={handlePostCreated} onCancel={() => setShowComposer(false)} />
        </div>
      )}

      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchPosts} /></div>}

      {posts.length === 0 && !error && !showComposer && (
        <EmptyState message="No posts yet." sub="Create your first post to start receiving replies." />
      )}

      {posts.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 24 }}>
          {posts.map((post) => (
            <PostWithReplies key={post.id} post={post} onTogglePublish={handleTogglePublish} />
          ))}
        </div>
      )}
    </div>
  );
}
