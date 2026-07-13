"use client";

import Link from "next/link";

interface OwnerRightRailProps {
  postsCount: number;
  publicAnswersCount: number;
  creatorId: string;
}

export default function OwnerRightRail({ postsCount, publicAnswersCount, creatorId }: OwnerRightRailProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column" as const, gap: 16 }}>
      <div className="card-surface" style={{ padding: "20px 22px" }}>
        <h3 style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)", margin: "0 0 14px", letterSpacing: "-.02em" }}>
          Quick Actions
        </h3>
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 8 }}>
          <Link href="/creator/posts" className="btn btn-primary btn-sm btn-full">
            ＋ New Post
          </Link>
          <Link href="/creator/live" className="btn btn-secondary btn-sm btn-full">
            🎙️ Go Live
          </Link>
          <Link href="/creator/profile" className="btn btn-ghost btn-sm btn-full">
            ✏️ Edit Profile
          </Link>
          <Link href={`/c/${encodeURIComponent(creatorId)}`} className="btn btn-ghost btn-sm btn-full">
            ↗ View Public Profile
          </Link>
        </div>
      </div>

      <div className="card-surface" style={{ padding: "20px 22px" }}>
        <h3 style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)", margin: "0 0 14px", letterSpacing: "-.02em" }}>
          Activity This Week
        </h3>
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "var(--slate)" }}>Posts</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{postsCount}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "var(--slate)" }}>Public Answers</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--purple)" }}>{publicAnswersCount}</span>
          </div>
        </div>
      </div>

      <div className="card-surface" style={{ padding: "20px 22px" }}>
        <h3 style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)", margin: "0 0 10px", letterSpacing: "-.02em" }}>
          Profile Strength
        </h3>
        <div style={{ height: 8, background: "var(--canvas)", borderRadius: "var(--radius-pill)", overflow: "hidden", marginBottom: 8 }}>
          <div
            style={{
              height: "100%",
              width: `${Math.min(100, Math.round(((postsCount > 0 ? 30 : 0) + (publicAnswersCount > 0 ? 30 : 0) + 40)))}%`,
              background: "var(--cta-gradient)",
              borderRadius: "var(--radius-pill)",
              transition: "width var(--slow)",
            }}
          />
        </div>
        <div style={{ fontSize: 11, color: "var(--muted)" }}>
          {postsCount === 0
            ? "Create your first post to get started."
            : publicAnswersCount === 0
              ? "Turn a reply into a Public Answer to boost engagement."
              : "Your profile is looking great!"}
        </div>
      </div>
    </div>
  );
}

