import { Bookmark, ExternalLink, Heart } from "lucide-react";
import Link from "next/link";
import AvatarDisplay from "@/components/AvatarDisplay";
import MediaRenderer from "@/components/media/MediaRenderer";
import { getMediaType } from "@/lib/media";
import type { CreatorProfileResponse, PostResponse } from "@/lib/types/api";

interface Props {
  post: PostResponse;
  creator?: CreatorProfileResponse;
  kind: "bookmarks" | "liked-posts";
  openLightbox: (url: string, title?: string) => void;
}

export default function SavedPostCard({ post, creator, kind, openLightbox }: Props) {
  const mediaType = getMediaType(post.mediaUrl);
  const SavedIcon = kind === "bookmarks" ? Bookmark : Heart;

  return <article className="post-card saved-post-card">
    <header className="post-author">
      <Link className="author-button" href={`/c/${encodeURIComponent(post.creatorId)}`}>
        <span className="avatar-ring">
          <AvatarDisplay name={creator?.displayName ?? "Creator"} avatarUrl={creator?.avatarUrl} size={50} borderRadius="50%" />
        </span>
        <span>
          <strong>{creator?.displayName ?? "Creator"}</strong>
          <small>{creator?.username ? `@${creator.username} · ` : ""}{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</small>
        </span>
      </Link>
      <span className="saved-post-state"><SavedIcon />{kind === "bookmarks" ? "Bookmarked" : "Liked"}</span>
    </header>
    <div className="saved-post-copy">
      <h2>{post.title}</h2>
      <p>{post.content}</p>
    </div>
    {post.mediaUrl && <MediaRenderer
      className={`${mediaType === "video" ? "hero-video" : "hero-photo"} saved-post-media`}
      src={post.mediaUrl}
      type={mediaType}
      alt={post.title}
      onClick={mediaType === "image" ? () => openLightbox(post.mediaUrl!, post.title) : undefined}
      fallbackLabel="Saved post media unavailable"
    />}
    <footer className="saved-post-footer">
      <span>Only you can see your saved activity.</span>
      <Link href={`/c/${encodeURIComponent(post.creatorId)}/p/${encodeURIComponent(post.id)}`}>Open full post <ExternalLink /></Link>
    </footer>
  </article>;
}
