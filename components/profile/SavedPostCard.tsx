import { Bookmark, ExternalLink, Heart } from "lucide-react";
import Link from "next/link";
import AvatarDisplay from "@/components/AvatarDisplay";
import PostMediaCarousel from "@/components/media/PostMediaCarousel";
import type { CreatorProfileResponse, PostResponse } from "@/lib/types/api";

interface Props {
  post: PostResponse;
  creator?: CreatorProfileResponse;
  kind: "bookmarks" | "liked-posts";
  openLightbox: (url: string, title?: string) => void;
}

export default function SavedPostCard({ post, creator, kind, openLightbox }: Props) {
  const SavedIcon = kind === "bookmarks" ? Bookmark : Heart;

  return <article className="post-card saved-post-card">
    <header className="post-author">
      <Link className="author-button" href={`/c/${encodeURIComponent(post.creatorId)}`}>
        <span className="avatar-ring">
          <AvatarDisplay name={creator?.displayName ?? "Member"} avatarUrl={creator?.avatarUrl} size={50} borderRadius="50%" />
        </span>
        <span>
          <strong>{creator?.displayName ?? "Member"}</strong>
          <small>{creator?.username ? `@${creator.username} · ` : ""}{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</small>
        </span>
      </Link>
      <span className="saved-post-state"><SavedIcon />{kind === "bookmarks" ? "Bookmarked" : "Liked"}</span>
    </header>
    <div className="saved-post-copy">
      <h2>{post.title}</h2>
      <p>{post.content}</p>
    </div>
    <PostMediaCarousel className="hero-photo saved-post-media" mediaUrl={post.mediaUrl} mediaUrls={post.mediaUrls} title={post.title} onOpen={(url) => openLightbox(url, post.title)} />
    <footer className="saved-post-footer">
      <span>Only you can see your saved activity.</span>
      <Link href={`/c/${encodeURIComponent(post.creatorId)}/p/${encodeURIComponent(post.id)}`}>Open full post <ExternalLink /></Link>
    </footer>
  </article>;
}
