"use client";

import Link from "next/link";
import type { PostResponse } from "@/lib/types/api";
import TimeDisplay from "@/components/TimeDisplay";

interface OwnerPostCardProps {
  post: PostResponse;
  creatorId: string;
  repliesCount?: number;
  publicAnswersCount?: number;
}

export default function OwnerPostCard({ post, creatorId, repliesCount, publicAnswersCount }: OwnerPostCardProps) {
  const href = `/c/${encodeURIComponent(creatorId)}/p/${encodeURIComponent(post.id)}`;
  const PREVIEW = 220;
  const preview = post.content.length > PREVIEW ? `${post.content.slice(0, PREVIEW)}…` : post.content;

  return (
    <Link href={href} style={{ textDecoration: "none", display: "block" }}>
      <article
        className="card card-lift"
        style={{ overflow: "hidden", cursor: "pointer" }}
      >
        <div style={{ padding: "10px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: "var(--purple)",
              textTransform: "uppercase" as const,
              letterSpacing: ".08em",
              background: "var(--soft-lavender)",
              borderRadius: "var(--radius-pill)",
              padding: "3px 10px",
            }}
          >
            Post
          </span>
          {!post.published && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "var(--warning)",
                background: "var(--warning-soft)",
                borderRadius: "var(--radius-pill)",
                padding: "3px 8px",
                border: "1px solid var(--warning-border)",
              }}
            >
              Draft
            </span>
          )}
          <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--faint)" }}>
            <TimeDisplay iso={post.publishedAt ?? post.createdAt} />
          </span>
        </div>

        {post.mediaUrl && (
          <div style={{ maxHeight: 180, overflow: "hidden" }}>
            {post.mediaUrl.match(/\.(mp4|webm|mov|avi)(\?|$)/i) ? (
              <video src={post.mediaUrl} style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
            ) : (
              <img src={post.mediaUrl} alt={post.title} style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
            )}
          </div>
        )}

        <div style={{ padding: "20px 24px" }}>
          <h3
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: "var(--ink)",
              margin: "0 0 8px",
              letterSpacing: "-.03em",
              lineHeight: 1.25,
            }}
          >
            {post.title}
          </h3>
          <p
            style={{
              fontSize: 14,
              color: "var(--slate)",
              margin: 0,
              lineHeight: 1.65,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical" as const,
              overflow: "hidden",
            }}
          >
            {preview}
          </p>
        </div>

        <div
          style={{
            padding: "12px 24px",
            borderTop: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: "var(--canvas)",
          }}
        >
          {repliesCount !== undefined && (
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
              💬 {repliesCount} {repliesCount === 1 ? "Reply" : "Replies"}
            </span>
          )}
          {publicAnswersCount !== undefined && publicAnswersCount > 0 && (
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--purple)" }}>
              ✦ {publicAnswersCount} Public {publicAnswersCount === 1 ? "Answer" : "Answers"}
            </span>
          )}
          <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 600, color: "var(--purple)" }}>
            View →
          </span>
        </div>
      </article>
    </Link>
  );
}

