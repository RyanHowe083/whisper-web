"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { CreatorProfileResponse, PostResponse, StitchResponse, LiveSessionResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import CreatorHeader from "@/components/public/CreatorHeader";
import PostListItem from "@/components/public/PostListItem";
import StitchedItem from "@/components/public/StitchedItem";
import PublicTopFansSection from "@/components/public/PublicTopFansSection";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

type Tab = "posts" | "stitched";

export default function CreatorProfilePage() {
  const params = useParams<{ creatorId: string }>();
  const creatorId = params.creatorId;

  const [creator, setCreator] = useState<CreatorProfileResponse | null>(null);
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [liveSession, setLiveSession] = useState<LiveSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("posts");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [creatorData, postsData] = await Promise.all([
        apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(creatorId)}`),
        apiClient.get<PostResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/posts`),
      ]);
      setCreator(creatorData);
      setPosts(postsData);
      try {
        const live = await apiClient.get<LiveSessionResponse[]>("/api/live/active");
        const creatorLive = live.find((s) => s.creatorId === creatorId) ?? null;
        setLiveSession(creatorLive);
      } catch { setLiveSession(null); }
      try {
        const stitchData = await apiClient.get<StitchResponse[]>(
          `/api/stitches?creatorId=${encodeURIComponent(creatorId)}`
        );
        setStitches(stitchData);
      } catch {
        try {
          const all = await apiClient.get<StitchResponse[]>("/api/stitches");
          setStitches(all.filter((s) => s.creatorId === creatorId));
        } catch {
          setStitches([]);
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load creator profile.");
    } finally {
      setLoading(false);
    }
  }, [creatorId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) return <LoadingSpinner />;

  const firstPostId = posts[0]?.id;

  const tabBtn = (t: Tab, label: string) => (
    <button
      onClick={() => setTab(t)}
      style={{
        padding: "8px 20px", fontSize: 14, fontWeight: tab === t ? 700 : 500,
        color: tab === t ? "var(--purple)" : "var(--muted)", background: tab === t ? "var(--soft-lavender)" : "transparent",
        border: "none", borderRadius: "var(--radius-pill)", cursor: "pointer", transition: "all var(--fast)",
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="page-wrap-wide">
      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchData} /></div>}
      {creator && <CreatorHeader creator={creator} creatorId={creatorId} firstPostId={firstPostId} />}

      {liveSession && (
        <Link href={`/live/${encodeURIComponent(liveSession.id)}`} style={{ textDecoration: "none", display: "block", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px", background: "linear-gradient(135deg, #dc2626 0%, #991b1b 100%)", borderRadius: "var(--radius)", boxShadow: "0 4px 16px rgba(220,38,38,.3)", cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#fff", display: "inline-block" }} />
              <span style={{ fontSize: 13, fontWeight: 800, color: "#fff", letterSpacing: ".05em" }}>LIVE NOW</span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 2 }}>{liveSession.title}</div>
              {liveSession.description && <div style={{ fontSize: 12, color: "rgba(255,255,255,.75)" }}>{liveSession.description}</div>}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,.9)", flexShrink: 0 }}>Watch &amp; Whisper →</div>
          </div>
        </Link>
      )}

      {creator && (
        <div>
          <PublicTopFansSection creatorId={creatorId} />

          <div style={{ display: "flex", gap: 4, padding: 4, background: "var(--surface)", borderRadius: "var(--radius-pill)", border: "1px solid var(--border)", width: "fit-content", marginBottom: 28 }}>
            {tabBtn("posts", "Posts")}
            {tabBtn("stitched", "Public Answers")}
          </div>

          {tab === "posts" && (
            <>
              {posts.length === 0 && <EmptyState message="No posts yet." sub="Check back soon." />}
              {posts.length > 0 && (
                <div className="card-surface" style={{ overflow: "hidden" }}>
                  {posts.map((post) => <PostListItem key={post.id} post={post} creatorId={creatorId} />)}
                </div>
              )}
            </>
          )}

          {tab === "stitched" && (
            <>
              {stitches.length === 0 && <EmptyState message="No public answers yet." sub="When the creator stitches a whisper, it appears here." />}
              <div style={{ display: "flex", flexDirection: "column" as const, gap: 16 }}>
                {stitches.map((s) => <StitchedItem key={s.id} stitch={s} creatorId={creatorId} />)}
              </div>
              {stitches.length > 0 && (
                <div style={{ textAlign: "center" as const, marginTop: 28 }}>
                  <Link href={`/c/${encodeURIComponent(creatorId)}/stitched`} style={{ fontSize: 14, color: "var(--purple)", fontWeight: 600 }}>
                    View all public answers →
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
