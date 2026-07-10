"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { FollowStatusResponse, CreatorProfileResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import LoadingSpinner from "@/components/LoadingSpinner";
import FollowButton from "@/components/FollowButton";
import EmptyState from "@/components/EmptyState";

interface FollowedCreator {
  creatorId: string;
  followedAt: string | null;
  profile: CreatorProfileResponse | null;
}

export default function FollowingPage() {
  const [items, setItems] = useState<FollowedCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const follows = await apiClient.get<FollowStatusResponse[]>("/api/fan/following");
      const active = follows.filter((f) => f.following);
      const withProfiles = await Promise.all(
        active.map(async (f) => {
          try {
            const profile = await apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(f.creatorId)}`);
            return { creatorId: f.creatorId, followedAt: f.followedAt, profile };
          } catch {
            return { creatorId: f.creatorId, followedAt: f.followedAt, profile: null };
          }
        })
      );
      setItems(withProfiles);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Set a fan identity in the Dev panel to see who you follow.");
      } else {
        setError("Failed to load following list.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUnfollow = (creatorId: string, following: boolean) => {
    if (!following) {
      setItems((prev) => prev.filter((i) => i.creatorId !== creatorId));
    }
  };

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  return (
    <div className="page-wrap" style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>Following</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Creators you follow — their posts show up in your home feed.</p>
      </div>

      {error && (
        <div style={{ padding: "12px 16px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius)", color: "var(--warning)", fontSize: 14, marginBottom: 20 }}>
          {error}
        </div>
      )}

      {!error && items.length === 0 && (
        <EmptyState message="You're not following anyone yet." sub="Find creators to follow and their posts will show here." />
      )}

      {items.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {items.map(({ creatorId, followedAt, profile }) => (
            <div key={creatorId} className="card" style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <Link href={`/c/${encodeURIComponent(creatorId)}`} style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 0 }}>
                <AvatarDisplay
                  name={profile?.displayName ?? "?"}
                  avatarUrl={profile?.avatarUrl ?? null}
                  size={48}
                  borderRadius="var(--radius-sm)"
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>
                    {profile?.displayName ?? creatorId}
                  </div>
                  {profile?.tagline && (
                    <div style={{ fontSize: 13, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>
                      {profile.tagline}
                    </div>
                  )}
                  {followedAt && (
                    <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2 }}>
                      Following since {new Date(followedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                    </div>
                  )}
                </div>
              </Link>
              <div style={{ flexShrink: 0 }}>
                <FollowButton creatorId={creatorId} initialFollowing={true} compact onFollowChange={handleUnfollow} />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="privacy-notice" style={{ marginTop: 24 }}>
        🔒 Your following list is private. Others cannot see who you follow.
      </div>
    </div>
  );
}

