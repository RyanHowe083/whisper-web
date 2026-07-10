"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { PostResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import PostComposer from "@/components/creator/PostComposer";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";

export default function CreatorPostsPage() {
  const router = useRouter();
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
    setPosts((prev) => [post, ...prev]);
    setShowComposer(false);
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
        <EmptyState message="No posts yet." sub="Create your first post to start accepting private replies." />
      )}

      {posts.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 24 }}>
          {posts.map((post) => (
            <div
              key={post.id}
              className="card-surface"
              style={{ padding: "20px 24px", cursor: "pointer" }}
              onClick={() => router.push(`/creator/posts/${encodeURIComponent(post.id)}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && router.push(`/creator/posts/${encodeURIComponent(post.id)}`)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" as const }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0, letterSpacing: "-.02em" }}>{post.title}</h3>
                    <span className={post.published ? "chip chip-replied" : "chip"}>{post.published ? "Published" : "Draft"}</span>
                  </div>
                  <p style={{ fontSize: 14, color: "var(--muted)", margin: 0, lineHeight: 1.55, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
                    {post.content}
                  </p>
                </div>
                <div style={{ display: "flex", flexDirection: "column" as const, alignItems: "flex-end", gap: 8, flexShrink: 0 }}>
                  <TimeDisplay iso={post.createdAt} />
                  <button
                    onClick={(e) => handleTogglePublish(e, post)}
                    className={`btn btn-sm ${post.published ? "btn-ghost" : "btn-secondary"}`}
                    style={{ color: post.published ? "var(--danger)" : "var(--success)" }}
                  >
                    {post.published ? "Unpublish" : "Publish"}
                  </button>
                  <span style={{ fontSize: 12, color: "var(--purple)", fontWeight: 500 }}>
                    View replies →
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
