"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse, PostResponse, StitchResponse, CreatorProfileResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import PostComposer from "@/components/creator/PostComposer";
import TimeDisplay from "@/components/TimeDisplay";
import TopFansWidget from "@/components/creator/TopFansWidget";

function StatCard({ value, label, color }: { value: number | string; label: string; color?: string }) {
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "22px 20px", boxShadow: "var(--shadow-sm)" }}>
      <div style={{ fontSize: 36, fontWeight: 850, color: color ?? "var(--ink)", letterSpacing: "-.05em", lineHeight: 1, marginBottom: 6 }}>{value}</div>
      <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>{label}</div>
    </div>
  );
}

export default function CreatorDashboardPage() {
  const [whispers, setWhispers] = useState<WhisperResponse[]>([]);
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      apiClient.get<WhisperResponse[]>("/api/creator/whispers"),
      apiClient.get<PostResponse[]>("/api/creator/posts"),
      apiClient.get<StitchResponse[]>("/api/creator/stitches"),
      apiClient.get<CreatorProfileResponse>("/api/creator/profile"),
    ]);
    if (results[0].status === "fulfilled") setWhispers((results[0].value as WhisperResponse[]) ?? []);
    if (results[1].status === "fulfilled") setPosts((results[1].value as PostResponse[]) ?? []);
    if (results[2].status === "fulfilled") setStitches((results[2].value as StitchResponse[]) ?? []);
    if (results[3].status === "fulfilled") setProfile(results[3].value as CreatorProfileResponse);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePostCreated = (post: PostResponse) => {
    setPosts((prev) => [post, ...prev]);
    setShowComposer(false);
  };

  if (loading) return <LoadingSpinner />;

  const unhandled = whispers.filter((w) => w.status === "CREATED").length;
  const published = posts.filter((p) => p.published).length;

  return (
    <div className="studio-page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 36, flexWrap: "wrap" as const, gap: 16 }}>
        <div>
          <div className="label-micro" style={{ marginBottom: 6 }}>Creator Studio</div>
          <h1 style={{ fontSize: "clamp(24px,3.5vw,34px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", margin: 0 }}>
            {profile?.displayName ?? "Dashboard"}
          </h1>
          {profile?.whispersEnabled ? (
            <span className="chip chip-replied" style={{ marginTop: 10, display: "inline-flex" }}>Accepting whispers</span>
          ) : (
            <span className="chip" style={{ marginTop: 10, display: "inline-flex" }}>Whispers off</span>
          )}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" as const }}>
          {profile && (
            <Link href={`/c/${encodeURIComponent(profile.id)}`} className="btn btn-secondary btn-sm">
              View Public Page
            </Link>
          )}
          <Link href="/creator/inbox" className="btn btn-primary btn-sm">
            {unhandled > 0 ? `Inbox (${unhandled} new)` : "Inbox"}
          </Link>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 36 }}>
        <StatCard value={unhandled} label="New Whispers" color={unhandled > 0 ? "var(--info)" : undefined} />
        <StatCard value={whispers.length} label="Total Whispers" />
        <StatCard value={published} label="Published Posts" />
        <StatCard value={stitches.length} label="Public Answers" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 24, alignItems: "start" }}>
        <div>
          {unhandled > 0 && (
            <div style={{ padding: "16px 20px", background: "var(--info-soft)", border: "1px solid var(--info-border)", borderRadius: "var(--radius)", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, color: "var(--info)", marginBottom: 2 }}>{unhandled} whisper{unhandled !== 1 ? "s" : ""} waiting for your response</div>
                <div style={{ fontSize: 13, color: "var(--slate)" }}>Fan prompts ready to react, reply, or stitch.</div>
              </div>
              <Link href="/creator/inbox" className="btn btn-primary btn-sm" style={{ flexShrink: 0 }}>Open Inbox</Link>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 750, color: "var(--ink)", margin: 0 }}>Posts</h2>
            <button onClick={() => setShowComposer(!showComposer)} className="btn btn-primary btn-sm">
              {showComposer ? "Cancel" : "+ New Post"}
            </button>
          </div>

          {showComposer && (
            <div style={{ marginBottom: 16 }}>
              <PostComposer onCreated={handlePostCreated} onCancel={() => setShowComposer(false)} />
            </div>
          )}

          {posts.length === 0 && !showComposer ? (
            <div className="card" style={{ padding: "32px 24px", textAlign: "center" as const }}>
              <p style={{ fontSize: 15, color: "var(--muted)", margin: 0 }}>No posts yet. Create your first post to start accepting whispers.</p>
            </div>
          ) : (
            <div className="card-surface" style={{ overflow: "hidden" }}>
              {posts.slice(0, 5).map((post) => (
                <div key={post.id} style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.01em" }}>{post.title}</span>
                      <span className={post.published ? "chip chip-replied" : "chip"}>{post.published ? "Published" : "Draft"}</span>
                    </div>
                    <p style={{ fontSize: 12, color: "var(--muted)", margin: 0, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{post.content}</p>
                  </div>
                  <TimeDisplay iso={post.createdAt} />
                </div>
              ))}
              {posts.length > 5 && (
                <div style={{ padding: "12px 18px", textAlign: "center" as const }}>
                  <Link href="/creator/posts" style={{ fontSize: 13, color: "var(--purple)", fontWeight: 600 }}>View all {posts.length} posts →</Link>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column" as const, gap: 14 }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "18px 18px", boxShadow: "var(--shadow-sm)" }}>
            <h3 style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)", margin: "0 0 14px" }}>Quick Actions</h3>
            <div style={{ display: "flex", flexDirection: "column" as const, gap: 8 }}>
              <Link href="/creator/inbox" className="btn btn-secondary btn-sm btn-full">View Inbox</Link>
              <Link href="/creator/posts" className="btn btn-secondary btn-sm btn-full">Manage Posts</Link>
              <Link href="/creator/stitched" className="btn btn-secondary btn-sm btn-full">Public Archive</Link>
              <Link href="/creator/profile" className="btn btn-ghost btn-sm btn-full">Settings</Link>
            </div>
          </div>

          {stitches.length > 0 && (
            <div className="card-surface" style={{ overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Recent Public Answers</h3>
                <Link href="/creator/stitched" style={{ fontSize: 12, color: "var(--purple)", fontWeight: 600 }}>All →</Link>
              </div>
              {stitches.slice(0, 3).map((s) => (
                <div key={s.id} style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
                  <p style={{ fontSize: 13, color: "var(--slate)", fontStyle: "italic", margin: "0 0 4px", lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{s.publicPrompt}</p>
                  <p style={{ fontSize: 13, color: "var(--ink)", margin: 0, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{s.publicResponse}</p>
                </div>
              ))}
            </div>
          )}

          <TopFansWidget />

          <div className="privacy-notice">
            🎭 Stitched answers never reveal fan identity.
          </div>
        </div>
      </div>
    </div>
  );
}

