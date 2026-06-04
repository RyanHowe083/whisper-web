"use client";

import { useEffect, useState, useCallback } from "react";
import type { PostResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import PostComposer from "@/components/creator/PostComposer";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";

export default function CreatorPostsPage() {
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    setPosts((prev) => [post, ...prev]);
  };

  const handleTogglePublish = async (post: PostResponse) => {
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

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-xl)" }}>
        <h1 style={{ fontSize: "var(--font-2xl)", fontWeight: 700, color: "var(--color-text)", margin: 0 }}>
          Your Posts
        </h1>
        <PostComposer onCreated={handlePostCreated} />
      </div>

      {error && (
        <div style={{ marginBottom: "var(--space-lg)" }}>
          <ErrorBanner message={error} onRetry={fetchPosts} />
        </div>
      )}

      {posts.length === 0 && !error && (
        <EmptyState message="No posts yet. Create your first post above." />
      )}

      {posts.length > 0 && (
        <div style={{ border: "1px solid var(--color-border)", borderRadius: "var(--radius-lg)", overflow: "hidden", background: "var(--color-surface)" }}>
          {posts.map((post) => (
            <div key={post.id} style={{ padding: "var(--space-lg)", borderBottom: "1px solid var(--color-border-light)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "var(--space-md)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)", marginBottom: "var(--space-xs)" }}>
                    <h3 style={{ fontSize: "var(--font-lg)", fontWeight: 600, color: "var(--color-text)", margin: 0 }}>
                      {post.title}
                    </h3>
                    <span style={{
                      fontSize: "var(--font-xs)",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "var(--radius-sm)",
                      background: post.published ? "var(--color-success-light)" : "var(--color-border-light)",
                      color: post.published ? "var(--color-success)" : "var(--color-text-faint)",
                      textTransform: "uppercase",
                    }}>
                      {post.published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p style={{ fontSize: "var(--font-md)", color: "var(--color-text-muted)", margin: 0, lineHeight: "var(--line-normal)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {post.content}
                  </p>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "var(--space-sm)", flexShrink: 0 }}>
                  <TimeDisplay iso={post.createdAt} />
                  <button
                    onClick={() => handleTogglePublish(post)}
                    style={{
                      padding: "var(--space-xs) var(--space-md)",
                      fontSize: "var(--font-xs)",
                      fontWeight: 600,
                      border: "1px solid var(--color-border)",
                      borderRadius: "var(--radius-sm)",
                      background: "none",
                      cursor: "pointer",
                      color: post.published ? "var(--color-error, #dc2626)" : "var(--color-success)",
                    }}
                  >
                    {post.published ? "Unpublish" : "Publish"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
