export type MediaKind = "image" | "video" | "clip" | "unknown";

interface MediaDescriptor {
  url?: string | null;
  mediaUrl?: string | null;
  videoUrl?: string | null;
  contentType?: string | null;
  mediaType?: string | null;
  type?: string | null;
}

const invalidValues = new Set(["", "null", "undefined", "about:blank", "#"]);
const imageExtension = /\.(avif|gif|jpe?g|png|svg|webp)(?:$|[?#])/i;
const videoExtension = /\.(m4v|mov|mp4|ogv|webm)(?:$|[?#])/i;

export function resolveMediaUrl(value?: string | null): string | null {
  const raw = value?.trim() ?? "";
  if (invalidValues.has(raw.toLowerCase())) return null;
  if (raw.startsWith("data:image/") || raw.startsWith("blob:")) return raw;
  if (raw.startsWith("/")) return raw;
  if (raw.startsWith("uploads/") || raw.startsWith("api/")) return `/${raw}`;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if ((url.hostname === "localhost" || url.hostname === "127.0.0.1")
      && (url.pathname.startsWith("/uploads/") || url.pathname.startsWith("/api/"))) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function getMediaType(media?: string | null | MediaDescriptor, fallback: MediaKind = "unknown"): MediaKind {
  if (!media) return fallback;
  const descriptor = typeof media === "string" ? { url: media } : media;
  const declared = `${descriptor.mediaType ?? ""} ${descriptor.contentType ?? ""} ${descriptor.type ?? ""}`.toLowerCase();
  if (declared.includes("clip")) return "clip";
  if (declared.includes("video")) return "video";
  if (declared.includes("image")) return "image";
  const value = resolveMediaUrl(descriptor.url ?? descriptor.mediaUrl ?? descriptor.videoUrl);
  if (!value) return "unknown";
  if (videoExtension.test(value) || /\/api\/live\/[^/]+\/recording(?:$|[?#])/.test(value)) return "video";
  if (imageExtension.test(value) || value.startsWith("data:image/")) return "image";
  return fallback;
}

export function isRenderableMedia(media?: string | null | MediaDescriptor, fallback: MediaKind = "unknown"): boolean {
  if (!media) return false;
  const descriptor = typeof media === "string" ? { url: media } : media;
  const value = resolveMediaUrl(descriptor.url ?? descriptor.mediaUrl ?? descriptor.videoUrl);
  return Boolean(value && getMediaType(descriptor, fallback) !== "unknown");
}

export function postMediaUrls(post: { mediaUrl?: string | null; mediaUrls?: string[] | null }): string[] {
  const urls = post.mediaUrls?.filter((url) => Boolean(resolveMediaUrl(url))) ?? [];
  if (urls.length) return [...new Set(urls)];
  return resolveMediaUrl(post.mediaUrl) ? [post.mediaUrl as string] : [];
}
