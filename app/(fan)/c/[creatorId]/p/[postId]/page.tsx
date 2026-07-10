"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { CreatorProfileResponse, PostResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import PostCardWithReply from "@/components/public/PostCardWithReply";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import AvatarDisplay from "@/components/AvatarDisplay";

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
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <Link href={`/c/${encodeURIComponent(creatorId)}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--muted)", fontWeight: 500, textDecoration: "none" }}>
          ←
        </Link>
        {creator && (
          <Link href={`/c/${encodeURIComponent(creatorId)}`} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <AvatarDisplay name={creator.displayName} avatarUrl={creator.avatarUrl} size={32} borderRadius="var(--radius-sm)" />
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{creator.displayName}</span>
          </Link>
        )}
      </div>

      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchData} /></div>}

      {post && creator && (
        <PostCardWithReply
          post={post}
          creatorId={creatorId}
          creatorName={creator.displayName}
          whispersEnabled={creator.whispersEnabled}
        />
      )}
    </div>
  );
}
