"use client";

import { useEffect, useState, useCallback } from "react";
import type { PostResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import PostComposer from "@/components/creator/PostComposer";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";

export default function CreatorPostsPage() {
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const [identityResolved, setIdentityResolved] = useState(false);

  useEffect(() => {
    const identity = getDevIdentity();
    setCreatorId(identity.creatorId);
    setIdentityResolved(true);
  }, []);

  const fetchPosts = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<PostResponse[]>(
        `/api/creators/${encodeURIComponent(id)}/posts`
      );
      setPosts(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load posts.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!identityResolved) return;
    if (creatorId) {
      fetchPosts(creatorId);
    } else {
      setLoading(false);
    }
  }, [identityResolved, creatorId, fetchPosts]);

  const handlePostCreated = (post: PostResponse) => {
    setPosts((prev) => [post, ...prev]);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "var(--space-xl)",
        }}
      >
        <h1
          style={{
            fontSize: "var(--font-2xl)",
            fontWeight: 700,
            color: "var(--color-text)",
            margin: 0,
          }}
        >
          Your Posts
        </h1>
        {creatorId && <PostComposer onCreated={handlePostCreated} />}
      </div>

      {!creatorId && (
        <div
          style={{
            padding: "var(--space-lg)",
            background: "var(--color-warn-light)",
            border: "1px solid var(--color-warn-border)",
            borderRadius: "var(--radius-lg)",
            fontSize: "var(--font-md)",
            color: "var(--color-warn)",
            marginBottom: "var(--space-lg)",
          }}
        >
          Set a Creator ID via the 🔧 Dev ID panel to view and create posts.
        </div>
      )}

      {error && (
        <div style={{ marginBottom: "var(--space-lg)" }}>
          <ErrorBanner message={error} onRetry={() => creatorId && fetchPosts(creatorId)} />
        </div>
      )}

      {creatorId && posts.length === 0 && !error && (
        <EmptyState message="No posts yet. Create your first post above." />
      )}

      {posts.length > 0 && (
        <div
          style={{
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            background: "var(--color-surface)",
          }}
        >
          {posts.map((post) => (
            <div
              key={post.id}
              style={{
                padding: "var(--space-lg)",
                borderBottom: "1px solid var(--color-border-light)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "var(--space-md)",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3
                    style={{
                      fontSize: "var(--font-lg)",
                      fontWeight: 600,
                      color: "var(--color-text)",
                      margin: 0,
                      marginBottom: "var(--space-xs)",
                    }}
                  >
                    {post.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "var(--font-md)",
                      color: "var(--color-text-muted)",
                      margin: 0,
                      lineHeight: "var(--line-normal)",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {post.content}
                  </p>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <TimeDisplay iso={post.createdAt} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
