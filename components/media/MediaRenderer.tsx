"use client";

import { Film, ImageOff, LoaderCircle, Play } from "lucide-react";
import { useState } from "react";
import { getMediaType, resolveMediaUrl, type MediaKind } from "@/lib/media";

interface MediaRendererProps {
  src?: string | null;
  type?: MediaKind;
  alt?: string;
  poster?: string | null;
  className?: string;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  preload?: "none" | "metadata" | "auto";
  onClick?: () => void;
  fallbackLabel?: string;
}

export default function MediaRenderer({
  src,
  type,
  alt = "Media",
  poster,
  className = "",
  controls = true,
  autoPlay = false,
  muted = false,
  loop = false,
  preload = "metadata",
  onClick,
  fallbackLabel = "Media unavailable",
}: MediaRendererProps) {
  const url = resolveMediaUrl(src);
  const kind = type && type !== "unknown" ? type : getMediaType(url);
  const [readyUrl, setReadyUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const status = !url || failedUrl === url ? "error" : readyUrl === url ? "ready" : "loading";

  if (!url || kind === "unknown" || status === "error") {
    return <div className={`media-fallback ${className}`} role="img" aria-label={fallbackLabel}>{kind === "video" || kind === "clip" ? <Film /> : <ImageOff />}<span>{fallbackLabel}</span></div>;
  }

  if (kind === "video" || kind === "clip") {
    return <div className={`media-frame ${status === "loading" ? "is-loading" : ""} ${className}`}>
      {status === "loading" && <span className="media-loading" role="status"><LoaderCircle /> Loading video</span>}
      <video
        src={url}
        poster={resolveMediaUrl(poster) ?? undefined}
        controls={controls}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        playsInline
        preload={preload}
        onLoadedData={() => setReadyUrl(url)}
        onCanPlay={() => setReadyUrl(url)}
        onError={() => setFailedUrl(url)}
      >Your browser cannot play this video.</video>
    </div>;
  }

  const image = <img src={url} alt={alt} loading="lazy" onLoad={() => setReadyUrl(url)} onError={() => setFailedUrl(url)} />;
  if (onClick) return <button type="button" className={`media-frame media-image-button ${status === "loading" ? "is-loading" : ""} ${className}`} onClick={onClick}>{status === "loading" && <span className="media-loading" role="status"><LoaderCircle /> Loading image</span>}{image}</button>;
  return <div className={`media-frame ${status === "loading" ? "is-loading" : ""} ${className}`}>{status === "loading" && <span className="media-loading" role="status"><LoaderCircle /> Loading image</span>}{image}</div>;
}

export function ImageMedia(props: Omit<MediaRendererProps, "type">) {
  return <MediaRenderer {...props} type="image" />;
}

export function VideoMedia(props: Omit<MediaRendererProps, "type">) {
  return <MediaRenderer {...props} type="video" />;
}

interface ClipPreviewProps {
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  title: string;
  durationSeconds?: number | null;
  className?: string;
  playable?: boolean;
}

export function ClipPreview({ videoUrl, thumbnailUrl, title, durationSeconds, className = "", playable = false }: ClipPreviewProps) {
  if (playable && resolveMediaUrl(videoUrl)) return <MediaRenderer src={videoUrl} type="clip" poster={thumbnailUrl} alt={title} className={className} fallbackLabel="Clip unavailable" />;
  const thumbnail = resolveMediaUrl(thumbnailUrl);
  return <div className={`clip-preview ${className}`}>
    {thumbnail ? <ImageMedia src={thumbnail} alt={`${title} thumbnail`} fallbackLabel="Clip thumbnail unavailable" /> : <div className="clip-preview-placeholder"><Film /><span>{title}</span></div>}
    <span className="clip-play" aria-hidden="true"><Play /></span>
    {durationSeconds ? <span className="clip-duration">{formatDuration(durationSeconds)}</span> : null}
  </div>;
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
