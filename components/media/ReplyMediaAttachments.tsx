import { ImageMedia } from "@/components/media/MediaRenderer";
import { resolveMediaUrl } from "@/lib/media";

export default function ReplyMediaAttachments({ mediaUrls, gifUrl }: { mediaUrls?: string[]; gifUrl?: string | null }) {
  const urls = [...(mediaUrls ?? []), ...(gifUrl ? [gifUrl] : [])].map(resolveMediaUrl).filter((url): url is string => Boolean(url));
  if (!urls.length) return null;
  return <div className="reply-attachments">{urls.map((url) => <ImageMedia key={url} src={url} alt="Reply attachment" fallbackLabel="Attachment unavailable" />)}</div>;
}
