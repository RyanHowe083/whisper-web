import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import AvatarDisplay from "@/components/AvatarDisplay";
import MediaRenderer from "@/components/media/MediaRenderer";
import RepostAttribution from "@/components/reposts/RepostAttribution";
import { getMediaType } from "@/lib/media";
import type { RepostResponse } from "@/lib/types/api";

interface Props {
  repost: RepostResponse;
  reposter: {
    id: string;
    displayName: string;
    avatarUrl?: string | null;
  };
  openLightbox?: (url: string, title?: string) => void;
}

export default function RepostCard({ repost, reposter, openLightbox }: Props) {
  const post = repost.originalPost;
  const creator = repost.originalCreator;
  const mediaType = getMediaType(post.mediaUrl);

  return <article className="repost-card panel">
    <RepostAttribution creatorId={reposter.id} displayName={reposter.displayName} avatarUrl={reposter.avatarUrl} repostedAt={repost.repostedAt} />
    <div className="repost-original">
      <header className="post-author">
        <Link className="author-button" href={`/c/${encodeURIComponent(creator.id)}`}>
          <span className="avatar-ring"><AvatarDisplay name={creator.displayName} avatarUrl={creator.avatarUrl} size={50} borderRadius="50%" /></span>
          <span>
            <strong>{creator.displayName}{creator.verified && <Check />}</strong>
            <small>{creator.username ? `@${creator.username} · ` : ""}Original post</small>
          </span>
        </Link>
        <time dateTime={post.publishedAt ?? post.createdAt}>{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</time>
      </header>
      <div className="repost-copy">
        <h2>{post.title}</h2>
        <p>{post.content}</p>
      </div>
      {post.mediaUrl && <MediaRenderer
        className={`${mediaType === "video" || mediaType === "clip" ? "hero-video" : "hero-photo"} repost-media`}
        src={post.mediaUrl}
        type={mediaType}
        alt={post.title}
        onClick={mediaType === "image" && openLightbox ? () => openLightbox(post.mediaUrl!, post.title) : undefined}
        fallbackLabel="Original post media unavailable"
      />}
      <footer className="repost-footer">
        <span>Shared from {creator.displayName}</span>
        <Link href={`/c/${encodeURIComponent(creator.id)}/p/${encodeURIComponent(post.id)}`}>View original post <ArrowUpRight /></Link>
      </footer>
    </div>
  </article>;
}
