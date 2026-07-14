import MediaRenderer, { ClipPreview } from "@/components/media/MediaRenderer";
import { getMediaType, isRenderableMedia } from "@/lib/media";

export interface MediaGridItem {
  id: string;
  url?: string | null;
  thumbnailUrl?: string | null;
  title: string;
  durationSeconds?: number | null;
  kind?: "image" | "video" | "clip";
}

export default function MediaGrid({ items, onOpen, className = "" }: { items: MediaGridItem[]; onOpen?: (item: MediaGridItem) => void; className?: string }) {
  const renderable = items.filter((item) => item.kind === "clip" || isRenderableMedia(item.url, item.kind ?? "unknown"));
  return <div className={`media-grid shared-media-grid ${className}`}>{renderable.map((item) => item.kind === "clip"
    ? <button type="button" key={item.id} onClick={() => onOpen?.(item)}><ClipPreview videoUrl={item.url} thumbnailUrl={item.thumbnailUrl} title={item.title} durationSeconds={item.durationSeconds} /></button>
    : <MediaRenderer key={item.id} src={item.url} type={item.kind ?? getMediaType(item.url)} alt={item.title} onClick={onOpen ? () => onOpen(item) : undefined} />)}</div>;
}
