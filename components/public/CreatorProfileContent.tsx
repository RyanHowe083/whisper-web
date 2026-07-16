"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import type { CreatorProfileResponse, PostResponse, StitchResponse, LiveSessionResponse, ClipResponse, RepostResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import CreatorHeader from "@/components/public/CreatorHeader";
import PostCardWithReply from "@/components/public/PostCardWithReply";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";
import PublicTopEight from "@/components/public/PublicTopEight";
import MediaRenderer, { ClipPreview } from "@/components/media/MediaRenderer";
import { getMediaType, isRenderableMedia, postMediaUrls } from "@/lib/media";
import RepostCard from "@/components/reposts/RepostCard";
import ReportDialog from "@/components/safety/ReportDialog";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";

type FeedEntry =
  | { kind: "post"; date: string; post: PostResponse }
  | { kind: "repost"; date: string; repost: RepostResponse }
  | { kind: "stitch"; date: string; stitch: StitchResponse };

function mergeAndSort(posts: PostResponse[], reposts: RepostResponse[], stitches: StitchResponse[]): FeedEntry[] {
  const entries: FeedEntry[] = [
    ...posts.map((p) => ({ kind: "post" as const, date: p.publishedAt ?? p.createdAt, post: p })),
    ...reposts.map((repost) => ({ kind: "repost" as const, date: repost.repostedAt, repost })),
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
  const [reposts, setReposts] = useState<RepostResponse[]>([]);
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [liveSession, setLiveSession] = useState<LiveSessionResponse | null>(null);
  const [clips, setClips] = useState<ClipResponse[]>([]);
  const [tab, setTab] = useState<"feed" | "media" | "clips">("feed");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [following, setFollowing] = useState<boolean | null>(null);
  const [followLoading, setFollowLoading] = useState(false);
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [actionError, setActionError] = useState("");
  const signedIn = Boolean(getAuthState().userId || process.env.NODE_ENV === "development" && getDevIdentity().userId);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [creatorData, postsData, repostsData] = await Promise.all([
        apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(creatorId)}`),
        apiClient.get<PostResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/posts`),
        apiClient.get<RepostResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/reposts`),
      ]);
      setCreator(creatorData);
      setPosts(postsData);
      setReposts(repostsData);
      if (signedIn) apiClient.get<CreatorProfileResponse>("/api/creator/profile").then((ownProfile) => setIsOwner(ownProfile.id === creatorId)).catch(() => setIsOwner(false));
      else setIsOwner(false);
      apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/clips`).then(setClips).catch(() => setClips([]));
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
  }, [creatorId, signedIn]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!showFollow) return;
    if (!signedIn) {
      setFollowing(false);
      return;
    }
    apiClient.get<{ following: boolean; userId: string; creatorId: string; followedAt: string | null }>(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`)
      .then((r) => setFollowing(r.following))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setFollowing(false);
      });
  }, [creatorId, showFollow, signedIn]);

  const handleFollow = async () => {
    if (followLoading) return;
    setFollowLoading(true);
    setActionError("");
    try {
      if (following) {
        await apiClient.delete(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`);
        setFollowing(false);
      } else {
        await apiClient.post(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`);
        setFollowing(true);
      }
      const authoritative = await apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(creatorId)}`);
      setCreator(authoritative);
      setFollowing(Boolean(authoritative.followedByCurrentUser));
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The follow request could not be completed.");
    } finally { setFollowLoading(false); }
  };

  const removePublicAnswer = async (id: string) => {
    setActionError("");
    try { await apiClient.delete(`/api/v1/creator/public-answers/${id}`); setStitches((items) => items.filter((item) => item.id !== id)); }
    catch (caught) { setActionError(caught instanceof ApiError ? caught.message : "The Public Answer could not be removed."); }
  };

  const removeClip = async (id: string) => {
    setActionError("");
    try { await apiClient.delete(`/api/creator/clips/${id}`); setClips((items) => items.filter((item) => item.id !== id)); }
    catch (caught) { setActionError(caught instanceof ApiError ? caught.message : "The clip could not be removed."); }
  };

  if (loading) return <LoadingSpinner />;

  if (!creator) return <main className="page-wrap public-profile-error"><ErrorBanner message={error || "Creator not found."} onRetry={fetchData} /></main>;

  const feed = mergeAndSort(posts, reposts, stitches);
  const firstPostId = posts[0]?.id;

  return (
    <main className="page-wrap-wide public-profile-page">
      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchData} /></div>}
      <CreatorHeader creator={creator} creatorId={creatorId} firstPostId={firstPostId} isOwner={isOwner} following={showFollow ? following : null} followLoading={followLoading} onFollow={handleFollow} />
      {actionError && <div className="profile-action-error" role="alert">{actionError}</div>}
      {creator.creatorToolsEnabled && <PublicTopEight creatorId={creatorId} isOwner={isOwner} />}

      {liveSession && (
        <Link href={`/live/${encodeURIComponent(liveSession.id)}`} style={{ textDecoration: "none", display: "block", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px", background: "linear-gradient(135deg, #dc2626 0%, #991b1b 100%)", borderRadius: "var(--radius)", boxShadow: "0 4px 16px rgba(220,38,38,.3)" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#fff", display: "inline-block", flexShrink: 0 }} />
            <span style={{ fontSize: 13, fontWeight: 800, color: "#fff", letterSpacing: ".05em", flexShrink: 0 }}>LIVE NOW</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{liveSession.title}</div>
              {liveSession.description && <div style={{ fontSize: 12, color: "rgba(255,255,255,.75)" }}>{liveSession.description}</div>}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,.9)", flexShrink: 0 }}>Watch &amp; Reply →</div>
          </div>
        </Link>
      )}

      <div className="tabs" role="tablist" aria-label="Profile content" style={{ marginBottom: 18 }}>
        <button className={`tab ${tab === "feed" ? "active" : ""}`} role="tab" aria-selected={tab === "feed"} onClick={() => setTab("feed")}>Posts &amp; Public Answers</button>
        <button className={`tab ${tab === "media" ? "active" : ""}`} role="tab" aria-selected={tab === "media"} onClick={() => setTab("media")}>Media</button>
        <button className={`tab ${tab === "clips" ? "active" : ""}`} role="tab" aria-selected={tab === "clips"} onClick={() => setTab("clips")}>Clips</button>
      </div>

      {tab === "feed" && feed.length === 0 && <EmptyState message="No posts yet." sub="Check back soon." />}
      {tab === "media" && posts.flatMap(postMediaUrls).length === 0 && <EmptyState message="No media yet." sub="Published photos will appear here." />}
      {tab === "clips" && clips.length === 0 && <EmptyState message="No clips yet." sub="Approved clips will appear here." />}

      {tab === "feed" && <div style={{ display: "flex", flexDirection: "column" as const, gap: 14 }}>
        {feed.map((entry) => {
          if (entry.kind === "repost") return <RepostCard key={`repost-${entry.repost.id}`} repost={entry.repost} reposter={{ id: creator.id, displayName: creator.displayName, avatarUrl: creator.avatarUrl }} />;
          if (entry.kind === "stitch") {
            const s = entry.stitch;
            return (
              <article key={`stitch-${s.id}`} className="card" style={{ overflow: "hidden" }}>
                <div style={{ padding: "10px 24px", background: "var(--private-gradient)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: "var(--purple)", fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: ".06em" }}>Public Answer</span>
                  <span style={{ fontSize: 10, color: "var(--glow-violet)" }}>✦</span>
                  <span style={{ fontSize: 11, color: "var(--faint)" }}>Identity hidden</span>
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
                  <Link className="btn btn-secondary btn-sm public-answer-open" href={`/public-answers/${s.id}`}>Open Public Answer</Link>
                  {isOwner ? <button type="button" className="safety-report-inline" onClick={() => void removePublicAnswer(s.id)}>Remove Public Answer</button> : <ReportDialog targetType="PUBLIC_ANSWER" targetId={s.id} targetLabel="Public Answer" triggerClassName="safety-report-inline" />}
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
              isOwner={isOwner === true}
            />
          );
        })}
      </div>}
      {tab === "media" && <div className="public-media-grid">{posts.flatMap((post) => postMediaUrls(post).map((url, index) => ({ post, url, index }))).filter((item) => isRenderableMedia(item.url, getMediaType(item.url))).map(({ post, url, index }) => <article key={`${post.id}-${index}`} className="card"><MediaRenderer src={url} type="image" alt={`${post.title}, image ${index + 1}`} className="public-profile-media" /><div className="media-card-title">{post.title}</div></article>)}</div>}
      {tab === "clips" && <div className="public-clips-grid">{clips.map((clip) => <article key={clip.id} className="card clip-report-card"><Link href={`/clips/${clip.id}`}><ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /><div className="media-card-title">{clip.title}</div></Link>{isOwner ? <button type="button" className="safety-report-inline" onClick={() => void removeClip(clip.id)}>Remove from profile</button> : <ReportDialog targetType="CLIP" targetId={clip.id} targetLabel="clip" triggerClassName="safety-report-inline" />}</article>)}</div>}
    </main>
  );
}

