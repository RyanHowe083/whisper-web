"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import type { CreatorProfileResponse, PostResponse, StitchResponse, LiveSessionResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import CreatorHeader from "@/components/public/CreatorHeader";
import PostCardWithReply from "@/components/public/PostCardWithReply";
import PublicTopFansSection from "@/components/public/PublicTopFansSection";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";

type FeedEntry =
  | { kind: "post"; date: string; post: PostResponse }
  | { kind: "stitch"; date: string; stitch: StitchResponse };

function mergeAndSort(posts: PostResponse[], stitches: StitchResponse[]): FeedEntry[] {
  const entries: FeedEntry[] = [
    ...posts.map((p) => ({ kind: "post" as const, date: p.publishedAt ?? p.createdAt, post: p })),
    ...stitches.map((s) => ({ kind: "stitch" as const, date: s.publishedAt ?? s.createdAt, stitch: s })),
  ];
  entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return entries;
}

interface Props {
  creatorId: string;
  showFollow?: boolean;
}

export default function CreatorProfileContent({ creatorId, showFollow = true }: Props) {
  const [creator, setCreator] = useState<CreatorProfileResponse | null>(null);
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [liveSession, setLiveSession] = useState<LiveSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [following, setFollowing] = useState<boolean | null>(null);
  const [followLoading, setFollowLoading] = useState(false);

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
        setLiveSession(live.find((s) => s.creatorId === creatorId) ?? null);
      } catch { setLiveSession(null); }
      try {
        const stitchData = await apiClient.get<StitchResponse[]>(`/api/stitches?creatorId=${encodeURIComponent(creatorId)}`);
        setStitches(stitchData);
      } catch {
        try {
          const all = await apiClient.get<StitchResponse[]>("/api/stitches");
          setStitches(all.filter((s) => s.creatorId === creatorId));
        } catch { setStitches([]); }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load creator profile.");
    } finally {
      setLoading(false);
    }
  }, [creatorId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!showFollow) return;
    apiClient.get<{ following: boolean; userId: string; creatorId: string; followedAt: string | null }>(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`)
      .then((r) => setFollowing(r.following))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setFollowing(false);
      });
  }, [creatorId, showFollow]);

  const handleFollow = async () => {
    if (followLoading) return;
    setFollowLoading(true);
    try {
      if (following) {
        await apiClient.delete(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`);
        setFollowing(false);
      } else {
        await apiClient.post(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`);
        setFollowing(true);
      }
    } catch { } finally { setFollowLoading(false); }
  };

  if (loading) return <LoadingSpinner />;

  const feed = mergeAndSort(posts, stitches);
  const firstPostId = posts[0]?.id;

  return (
    <div className="page-wrap-wide">
      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchData} /></div>}
      {creator && <CreatorHeader creator={creator} creatorId={creatorId} firstPostId={firstPostId} />}

      {creator && showFollow && following !== null && (
        <div style={{ marginBottom: 20, display: "flex", gap: 10 }}>
          <button
            onClick={handleFollow}
            disabled={followLoading}
            className={`btn btn-sm ${following ? "btn-secondary" : "btn-primary"}`}
          >
            {followLoading ? "…" : following ? "✓ Following" : "Follow"}
          </button>
        </div>
      )}

      {liveSession && (
        <Link href={`/live/${encodeURIComponent(liveSession.id)}`} style={{ textDecoration: "none", display: "block", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px", background: "linear-gradient(135deg, #dc2626 0%, #991b1b 100%)", borderRadius: "var(--radius)", boxShadow: "0 4px 16px rgba(220,38,38,.3)" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#fff", display: "inline-block", flexShrink: 0 }} />
            <span style={{ fontSize: 13, fontWeight: 800, color: "#fff", letterSpacing: ".05em", flexShrink: 0 }}>LIVE NOW</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{liveSession.title}</div>
              {liveSession.description && <div style={{ fontSize: 12, color: "rgba(255,255,255,.75)" }}>{liveSession.description}</div>}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,.9)", flexShrink: 0 }}>Watch &amp; Whisper →</div>
          </div>
        </Link>
      )}

      {creator && <PublicTopFansSection creatorId={creatorId} />}

      {feed.length === 0 && <EmptyState message="No posts yet." sub="Check back soon." />}

      <div style={{ display: "flex", flexDirection: "column" as const, gap: 14 }}>
        {feed.map((entry, i) => {
          if (entry.kind === "stitch") {
            const s = entry.stitch;
            return (
              <article key={`stitch-${s.id}`} className="card" style={{ overflow: "hidden" }}>
                <div style={{ padding: "10px 24px", background: "var(--private-gradient)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: "var(--purple)", fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: ".06em" }}>Public Answer</span>
                  <span style={{ fontSize: 10, color: "var(--glow-violet)" }}>✦</span>
                  <span style={{ fontSize: 11, color: "var(--faint)" }}>Fan identity not shown</span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--faint)" }}>
                    {s.publishedAt && <TimeDisplay iso={s.publishedAt} />}
                  </span>
                </div>
                <div style={{ padding: "20px 24px" }}>
                  <blockquote style={{ fontSize: 15, color: "var(--slate)", fontStyle: "italic", lineHeight: 1.7, paddingLeft: 16, borderLeft: "3px solid var(--border-strong)", margin: "0 0 16px" }}>
                    {s.publicPrompt}
                  </blockquote>
                  <div style={{ fontSize: 16, color: "var(--ink)", lineHeight: 1.75 }}>
                    {s.publicResponse}
                  </div>
                </div>
              </article>
            );
          }
          const p = entry.post;
          return (
            <PostCardWithReply
              key={`post-${p.id}`}
              post={p}
              creatorId={creatorId}
              creatorName={creator?.displayName ?? "Creator"}
              whispersEnabled={creator?.whispersEnabled ?? false}
            />
          );
        })}
      </div>
    </div>
  );
}

