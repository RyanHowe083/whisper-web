import Link from "next/link";
import type { CreatorProfileResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";

interface CreatorHeaderProps {
  creator: CreatorProfileResponse;
  creatorId: string;
  firstPostId?: string;
}

export default function CreatorHeader({
  creator,
  creatorId,
  firstPostId,
}: CreatorHeaderProps) {
  return (
    <div style={{ marginBottom: 40 }}>
      <div
        style={{
          height: 160,
          background: creator.coverImageUrl
            ? `url(${creator.coverImageUrl}) center/cover no-repeat`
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
          padding: "0 28px 28px",
          boxShadow: "var(--shadow-card)",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 16,
            marginBottom: 20,
            position: "relative",
          }}
        >
          <div style={{ marginTop: -48, flexShrink: 0, position: "relative", zIndex: 1 }}>
            <AvatarDisplay
              name={creator.displayName}
              avatarUrl={creator.avatarUrl}
              size={96}
              borderRadius="var(--radius)"
              border="3px solid var(--surface)"
              shadow="var(--shadow-purple)"
            />
          </div>
          <div style={{ paddingBottom: 4, flex: 1 }}>
            {creator.whispersEnabled ? (
              <span
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  fontSize: 12, fontWeight: 700, color: "var(--success)",
                  background: "var(--success-soft)", border: "1px solid var(--success-border)",
                  borderRadius: "var(--radius-pill)", padding: "3px 12px",
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
                Accepting whispers
              </span>
            ) : (
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--faint)", background: "var(--canvas)", borderRadius: "var(--radius-pill)", padding: "3px 12px", border: "1px solid var(--border)" }}>
                Not accepting whispers
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24, flexWrap: "wrap" as const }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1
              style={{
                fontSize: "clamp(22px,3vw,30px)",
                fontWeight: 800,
                color: "var(--ink)",
                margin: 0,
                marginBottom: creator.tagline ? 4 : 8,
                letterSpacing: "-.03em",
              }}
            >
              {creator.displayName}
            </h1>
            {creator.tagline && (
              <p
                style={{
                  fontSize: 13,
                  color: "var(--purple)",
                  fontWeight: 600,
                  margin: "0 0 8px",
                  letterSpacing: "-.01em",
                }}
              >
                {creator.tagline}
              </p>
            )}
            {creator.bio && (
              <p
                style={{
                  fontSize: 15,
                  color: "var(--slate)",
                  lineHeight: 1.6,
                  margin: 0,
                  maxWidth: 480,
                }}
              >
                {creator.bio}
              </p>
            )}
          </div>
          {creator.whispersEnabled && firstPostId && (
            <Link href={`/c/${encodeURIComponent(creatorId)}/p/${encodeURIComponent(firstPostId)}`} className="btn btn-primary">
              🔒 Ask Privately
            </Link>
          )}
        </div>
        <p
          style={{
            marginTop: 12,
            fontSize: 12,
            color: "var(--faint)",
          }}
        >
          Your whisper is private. Only this creator sees it.
        </p>
      </div>
    </div>
  );
}
