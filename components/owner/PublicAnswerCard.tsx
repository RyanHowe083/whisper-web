"use client";

import type { StitchResponse } from "@/lib/types/api";
import TimeDisplay from "@/components/TimeDisplay";

interface PublicAnswerCardProps {
  stitch: StitchResponse;
}

export default function PublicAnswerCard({ stitch }: PublicAnswerCardProps) {
  return (
    <article className="card" style={{ overflow: "hidden" }}>
      <div
        style={{
          padding: "10px 24px",
          background: "var(--private-gradient)",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            color: "var(--deep-violet)",
            textTransform: "uppercase" as const,
            letterSpacing: ".08em",
            background: "var(--soft-lavender)",
            borderRadius: "var(--radius-pill)",
            padding: "3px 10px",
          }}
        >
          Public Answer
        </span>
        <span style={{ fontSize: 10, color: "var(--glow-violet)" }}>✦</span>
        <span style={{ fontSize: 11, color: "var(--faint)", fontWeight: 500 }}>
          Identity hidden
        </span>
        <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--faint)" }}>
          {stitch.publishedAt && <TimeDisplay iso={stitch.publishedAt} />}
        </span>
      </div>

      <div style={{ padding: "22px 24px" }}>
        <blockquote
          style={{
            fontSize: 15,
            color: "var(--slate)",
            fontStyle: "italic",
            lineHeight: 1.7,
            paddingLeft: 18,
            borderLeft: "3px solid var(--border-strong)",
            margin: "0 0 18px",
            position: "relative" as const,
          }}
        >
          &ldquo;{stitch.publicPrompt}&rdquo;
        </blockquote>
        <div
          style={{
            fontSize: 15,
            color: "var(--ink)",
            lineHeight: 1.75,
            fontWeight: 400,
          }}
        >
          {stitch.publicResponse}
        </div>
      </div>
    </article>
  );
}

