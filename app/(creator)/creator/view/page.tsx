"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CreatorProfileResponse, PostResponse, StitchResponse, WhisperResponse } from "@/lib/types/api";
import OwnerHero from "@/components/owner/OwnerHero";
import OwnerStatsStrip from "@/components/owner/OwnerStatsStrip";
import OwnerPostCard from "@/components/owner/OwnerPostCard";
import PublicAnswerCard from "@/components/owner/PublicAnswerCard";
import OwnerRightRail from "@/components/owner/OwnerRightRail";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

type FeedEntry =
  | { kind: "post"; date: string; post: PostResponse }
  | { kind: "publicAnswer"; date: string; stitch: StitchResponse };

function buildFeed(posts: PostResponse[], stitches: StitchResponse[]): FeedEntry[] {
  const entries: FeedEntry[] = [
    ...posts.map((p) => ({ kind: "post" as const, date: p.publishedAt ?? p.createdAt, post: p })),
    ...stitches.map((s) => ({ kind: "publicAnswer" as const, date: s.publishedAt ?? s.createdAt, stitch: s })),
  ];
  entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return entries;
}

export default function MyProfileViewPage() {
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [whispers, setWhispers] = useState<WhisperResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const profileData = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
      setProfile(profileData);

      const [postsData] = await Promise.all([
        apiClient.get<PostResponse[]>(`/api/creators/${encodeURIComponent(profileData.id)}/posts`),
      ]);
      setPosts(postsData);

      try {
        const stitchData = await apiClient.get<StitchResponse[]>(`/api/stitches?creatorId=${encodeURIComponent(profileData.id)}`);
        setStitches(stitchData);
      } catch {
        try {
          const all = await apiClient.get<StitchResponse[]>("/api/stitches");
          setStitches(all.filter((s) => s.creatorId === profileData.id));
        } catch {
          setStitches([]);
        }
      }

      try {
        const whisperData = await apiClient.get<WhisperResponse[]>("/api/creator/whispers");
        setWhispers(whisperData);
      } catch {
        setWhispers([]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
        <LoadingSpinner />
      </div>
    );
  }

  if (!profile) {
    return error ? <div className="page-wrap"><ErrorBanner message={error} onRetry={fetchData} /></div> : null;
  }

  const feed = buildFeed(posts, stitches);
  const totalReplies = whispers.length;
  const totalPublicAnswers = stitches.length;

  const stats = [
    { label: "Posts", value: posts.length },
    { label: "Replies", value: totalReplies },
    { label: "Public Answers", value: totalPublicAnswers },
  ];

  return (
    <div style={{ width: "100%", maxWidth: 1200, margin: "0 auto", padding: "32px 24px" }}>
      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchData} /></div>}

      <OwnerHero profile={profile} />
      <OwnerStatsStrip stats={stats} />

      <div className="owner-content-grid">
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 18 }}>
          {feed.length === 0 && (
            <EmptyState message="No content yet." sub="Create your first post to get started." />
          )}
          {feed.map((entry) => {
            if (entry.kind === "publicAnswer") {
              return (
                <PublicAnswerCard key={`pa-${entry.stitch.id}`} stitch={entry.stitch} />
              );
            }
            const postWhispers = whispers.filter((w) => w.postId === entry.post.id);
            const postStitchCount = postWhispers.filter((w) => w.stitchedAt).length;
            return (
              <OwnerPostCard
                key={`post-${entry.post.id}`}
                post={entry.post}
                creatorId={profile.id}
                repliesCount={postWhispers.length}
                publicAnswersCount={postStitchCount}
              />
            );
          })}
        </div>

        <div className="owner-right-rail">
          <OwnerRightRail
            postsCount={posts.length}
            publicAnswersCount={totalPublicAnswers}
            creatorId={profile.id}
          />
        </div>
      </div>
    </div>
  );
}
