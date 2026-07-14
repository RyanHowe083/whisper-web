"use client";

import { resolveMediaUrl } from "@/lib/media";

interface AvatarDisplayProps {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  borderRadius?: string;
  border?: string;
  shadow?: string;
  fontSize?: number;
}

const GRADIENT_SEEDS = [
  "linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)",
  "linear-gradient(135deg, #0891B2 0%, #0E7490 100%)",
  "linear-gradient(135deg, #059669 0%, #047857 100%)",
  "linear-gradient(135deg, #D97706 0%, #B45309 100%)",
  "linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)",
  "linear-gradient(135deg, #7C3AED 0%, #2563EB 100%)",
];

function deterministicGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return GRADIENT_SEEDS[Math.abs(hash) % GRADIENT_SEEDS.length];
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function AvatarDisplay({
  name,
  avatarUrl,
  size = 48,
  borderRadius = "var(--radius-sm)",
  border,
  shadow,
  fontSize,
}: AvatarDisplayProps) {
  const computedFontSize = fontSize ?? Math.round(size * 0.35);

  const containerStyle: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius,
    border,
    boxShadow: shadow,
    flexShrink: 0,
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: deterministicGradient(name || "?"),
    fontSize: computedFontSize,
    fontWeight: 900,
    color: "#fff",
    letterSpacing: "-0.02em",
    userSelect: "none",
  };

  const resolvedAvatarUrl = resolveMediaUrl(avatarUrl);

  if (resolvedAvatarUrl) {
    return (
      <div style={containerStyle}>
        <img
          src={resolvedAvatarUrl}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      </div>
    );
  }

  return <div style={containerStyle}>{initials(name || "?")}</div>;
}

