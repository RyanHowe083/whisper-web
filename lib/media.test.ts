import { describe, expect, it } from "vitest";
import { getMediaType, isRenderableMedia, postMediaUrls, resolveMediaUrl } from "./media";

describe("media utilities", () => {
  it("normalizes backend media paths to the frontend origin", () => {
    expect(resolveMediaUrl("/uploads/posts/photo.png")).toBe("/uploads/posts/photo.png");
    expect(resolveMediaUrl("uploads/posts/photo.png")).toBe("/uploads/posts/photo.png");
    expect(resolveMediaUrl("http://localhost:8081/api/live/session/recording?download=false"))
      .toBe("/api/live/session/recording?download=false");
    expect(resolveMediaUrl("http://127.0.0.1:9090/uploads/clips/thumb.webp"))
      .toBe("/uploads/clips/thumb.webp");
  });

  it("preserves valid remote media and rejects invalid placeholders", () => {
    expect(resolveMediaUrl("https://cdn.example.com/media/video.mp4"))
      .toBe("https://cdn.example.com/media/video.mp4");
    expect(resolveMediaUrl("javascript:alert(1)")).toBe(null);
    expect(resolveMediaUrl("undefined")).toBe(null);
  });

  it("detects images, videos, clips, and protected recordings", () => {
    expect(getMediaType("/uploads/posts/image.jpg")).toBe("image");
    expect(getMediaType("/uploads/posts/video.webm")).toBe("video");
    expect(getMediaType("/api/live/session-id/recording")).toBe("video");
    expect(getMediaType({ videoUrl: "/uploads/clips/clip", type: "CLIP" })).toBe("clip");
  });

  it("only marks valid typed media as renderable", () => {
    expect(isRenderableMedia("/uploads/posts/image.png")).toBe(true);
    expect(isRenderableMedia({ url: "/uploads/posts/asset", contentType: "video/mp4" })).toBe(true);
    expect(isRenderableMedia("/uploads/posts/asset")).toBe(false);
    expect(isRenderableMedia("about:blank", "image")).toBe(false);
  });

  it("prefers ordered carousel attachments and falls back to legacy media", () => {
    expect(postMediaUrls({ mediaUrl: "/uploads/legacy.png", mediaUrls: ["/uploads/one.png", "/uploads/two.png", "/uploads/one.png"] }))
      .toEqual(["/uploads/one.png", "/uploads/two.png"]);
    expect(postMediaUrls({ mediaUrl: "/uploads/legacy.png" })).toEqual(["/uploads/legacy.png"]);
  });
});
