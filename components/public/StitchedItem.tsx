import Link from "next/link";
import type { StitchResponse } from "@/lib/types/api";

interface StitchedItemProps {
  stitch: StitchResponse;
  creatorId?: string;
}

export default function StitchedItem({ stitch, creatorId }: StitchedItemProps) {
  return (
    <article className="card" style={{ overflow: "hidden" }}>
      <div style={{ padding: "10px 22px", background: "var(--private-gradient)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 12, color: "var(--purple)", fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: ".06em" }}>From a private Whisper</span>
        <span style={{ fontSize: 10, color: "var(--glow-violet)" }}>✦</span>
        <span style={{ fontSize: 11, color: "var(--faint)", fontWeight: 500 }}>Fan identity not shown</span>
      </div>

      <div style={{ padding: "24px 28px" }}>
        <blockquote style={{ fontSize: 15, color: "var(--slate)", fontStyle: "italic", lineHeight: 1.7, paddingLeft: 18, borderLeft: "3px solid var(--border-strong)", margin: "0 0 20px", position: "relative" as const }}>
          {stitch.publicPrompt}
        </blockquote>
        <div style={{ fontSize: 16, color: "var(--ink)", lineHeight: 1.75, fontWeight: 400 }}>
          {stitch.publicResponse}
        </div>
      </div>

      <div style={{ padding: "14px 28px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" as const, gap: 12, background: "var(--canvas)" }}>
        <span style={{ fontSize: 12, color: "var(--faint)" }}>
          {stitch.publishedAt && new Date(stitch.publishedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
        </span>
        {creatorId && (
          <Link href={`/c/${encodeURIComponent(creatorId)}`} style={{ fontSize: 13, fontWeight: 600, color: "var(--purple)" }}>
            Ask your own private question →
          </Link>
        )}
      </div>
    </article>
  );
}
