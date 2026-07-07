import Link from "next/link";
import type { PostResponse } from "@/lib/types/api";

interface PostListItemProps {
  post: PostResponse;
  creatorId: string;
}

export default function PostListItem({ post, creatorId }: PostListItemProps) {
  const href = `/c/${encodeURIComponent(creatorId)}/p/${encodeURIComponent(post.id)}`;
  return (
    <div style={{ padding: "22px 28px", borderBottom: "1px solid var(--border)", background: "var(--surface)", transition: "background var(--fast)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--canvas)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
    >
      {post.mediaUrl && (
        <Link href={href} style={{ display: "block", marginBottom: 14 }}>
          {post.mediaUrl.match(/\.(mp4|webm|mov|avi)(\?|$)/i) ? (
            <video src={post.mediaUrl} controls style={{ width: "100%", maxHeight: 240, borderRadius: "var(--radius-sm)", display: "block" }} />
          ) : (
            <img src={post.mediaUrl} alt={post.title} style={{ width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: "var(--radius-sm)", display: "block" }} />
          )}
        </Link>
      )}
      <Link href={href} style={{ textDecoration: "none", display: "block", marginBottom: 12 }}>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--ink)", margin: 0, marginBottom: 8, lineHeight: 1.3, letterSpacing: "-.02em" }}>
          {post.title}
        </h3>
        <p style={{ fontSize: 14, color: "var(--slate)", margin: 0, lineHeight: 1.6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
          {post.content}
        </p>
      </Link>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" as const, gap: 8 }}>
        <span style={{ fontSize: 12, color: "var(--faint)" }}>
          {new Date(post.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
        </span>
        <Link href={href} className="btn btn-primary btn-sm">
          🔒 Whisper about this →
        </Link>
      </div>
    </div>
  );
}
