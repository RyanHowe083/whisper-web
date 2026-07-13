"use client";

import Link from "next/link";
import type { CreatorProfileResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";

interface OwnerHeroProps {
  profile: CreatorProfileResponse;
}

export default function OwnerHero({ profile }: OwnerHeroProps) {
  const topics = profile.topics
    ? profile.topics.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  return (
    <section style={{ marginBottom: 32 }}>
      <div
        style={{
          height: 220,
          background: profile.coverImageUrl
            ? `url(${profile.coverImageUrl}) center/cover no-repeat`
            : "var(--hero-gradient)",
          borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
          border: "1px solid var(--border)",
          borderBottom: "none",
          position: "relative",
        }}
      />
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderTop: "none",
          borderRadius: "0 0 var(--radius-lg) var(--radius-lg)",
          padding: "0 32px 32px",
          boxShadow: "var(--shadow-card)",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 20,
            marginBottom: 20,
          }}
        >
          <div style={{ marginTop: -56, flexShrink: 0, position: "relative", zIndex: 1 }}>
            <AvatarDisplay
              name={profile.displayName}
              avatarUrl={profile.avatarUrl}
              size={112}
              borderRadius="50%"
              border="4px solid var(--surface)"
              shadow="var(--shadow-purple)"
            />
          </div>
          <div style={{ paddingBottom: 6, flex: 1 }}>
            {profile.whispersEnabled ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--success)",
                  background: "var(--success-soft)",
                  border: "1px solid var(--success-border)",
                  borderRadius: "var(--radius-pill)",
                  padding: "4px 14px",
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
                Accepting replies
              </span>
            ) : (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--faint)",
                  background: "var(--canvas)",
                  borderRadius: "var(--radius-pill)",
                  padding: "4px 14px",
                  border: "1px solid var(--border)",
                }}
              >
                Not accepting replies
              </span>
            )}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 24,
            flexWrap: "wrap" as const,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1
              style={{
                fontSize: "clamp(26px,3.5vw,34px)",
                fontWeight: 800,
                color: "var(--ink)",
                margin: 0,
                marginBottom: 4,
                letterSpacing: "-.04em",
                lineHeight: 1.15,
              }}
            >
              {profile.displayName}
            </h1>
            {profile.tagline && (
              <p
                style={{
                  fontSize: 14,
                  color: "var(--purple)",
                  fontWeight: 600,
                  margin: "0 0 8px",
                  letterSpacing: "-.01em",
                }}
              >
                {profile.tagline}
              </p>
            )}
            {topics.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" as const, marginBottom: 10 }}>
                {topics.map((topic) => (
                  <span
                    key={topic}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--purple)",
                      background: "var(--soft-lavender)",
                      borderRadius: "var(--radius-pill)",
                      padding: "3px 10px",
                      letterSpacing: ".02em",
                    }}
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}
            {profile.bio && (
              <p
                style={{
                  fontSize: 15,
                  color: "var(--slate)",
                  lineHeight: 1.65,
                  margin: 0,
                  maxWidth: 520,
                }}
              >
                {profile.bio}
              </p>
            )}
            {profile.createdAt && (
              <div style={{ marginTop: 8, fontSize: 12, color: "var(--faint)" }}>
                Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" as const, flexShrink: 0 }}>
            <Link href="/creator/profile" className="btn btn-secondary btn-sm">
              ✏️ Edit Profile
            </Link>
            <Link href="/creator/posts" className="btn btn-primary btn-sm">
              ＋ New Post
            </Link>
            <Link href="/creator/live" className="btn btn-secondary btn-sm">
              🎙️ Go Live
            </Link>
            <Link href={`/c/${encodeURIComponent(profile.id)}`} className="btn btn-ghost btn-sm">
              ↗ View Public Profile
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

