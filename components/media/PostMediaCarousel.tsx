"use client";

import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import { useRef, useState } from "react";
import { postMediaUrls } from "@/lib/media";
import MediaRenderer from "@/components/media/MediaRenderer";

interface Props {
  mediaUrl?: string | null;
  mediaUrls?: string[] | null;
  title: string;
  className?: string;
  onOpen?: (url: string) => void;
}

export default function PostMediaCarousel({ mediaUrl, mediaUrls, title, className = "", onOpen }: Props) {
  const urls = postMediaUrls({ mediaUrl, mediaUrls });
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  if (!urls.length) return null;

  const move = (index: number) => {
    const next = Math.max(0, Math.min(urls.length - 1, index));
    track.current?.children[next]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    setActive(next);
  };

  return <div className={`post-carousel ${className}`}>
    <div
      ref={track}
      className="post-carousel-track"
      onScroll={(event) => {
        const node = event.currentTarget;
        if (node.clientWidth) setActive(Math.round(node.scrollLeft / node.clientWidth));
      }}
    >
      {urls.map((url, index) => <div className="post-carousel-slide" key={`${url}-${index}`}>
        <MediaRenderer src={url} type="image" alt={`${title}, image ${index + 1} of ${urls.length}`} onClick={onOpen ? () => onOpen(url) : undefined} fallbackLabel="Post image unavailable" />
      </div>)}
    </div>
    {urls.length > 1 && <>
      <span className="post-carousel-count"><Images />{active + 1}/{urls.length}</span>
      <button className="post-carousel-back" type="button" onClick={() => move(active - 1)} disabled={active === 0} aria-label="Previous image"><ChevronLeft /></button>
      <button className="post-carousel-next" type="button" onClick={() => move(active + 1)} disabled={active === urls.length - 1} aria-label="Next image"><ChevronRight /></button>
      <div className="post-carousel-dots" aria-label={`Image ${active + 1} of ${urls.length}`}>{urls.map((_, index) => <button key={index} type="button" aria-label={`Show image ${index + 1}`} aria-current={active === index} onClick={() => move(index)} />)}</div>
    </>}
  </div>;
}
