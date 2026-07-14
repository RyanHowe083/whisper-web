"use client";

import { useEffect, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import { conversationModeOptions, postAudienceOptions } from "@/lib/conversation";
import type { ConversationMode, PostAudience, PostCreateRequest, PostResponse, UploadMediaResponse } from "@/lib/types/api";

interface PostComposerProps {
  onCreated: (post: PostResponse) => void;
  onCancel?: () => void;
}

export default function PostComposer({ onCreated, onCancel }: PostComposerProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [conversationMode, setConversationMode] = useState<ConversationMode>("PUBLIC");
  const [audience, setAudience] = useState<PostAudience>("PUBLIC");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [createdWithoutMedia, setCreatedWithoutMedia] = useState<PostResponse | null>(null);

  useEffect(() => {
    const draft = localStorage.getItem("whisper_post_draft");
    if (!draft) return;
    try {
      const parsed = JSON.parse(draft) as { title?: string; content?: string; conversationMode?: ConversationMode; audience?: PostAudience };
      setTitle(parsed.title ?? "");
      setContent(parsed.content ?? "");
      setConversationMode(parsed.conversationMode ?? "PUBLIC");
      setAudience(parsed.audience ?? "PUBLIC");
    } catch {
      localStorage.removeItem("whisper_post_draft");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => localStorage.setItem("whisper_post_draft", JSON.stringify({ title, content, conversationMode, audience })), 300);
    return () => window.clearTimeout(timeout);
  }, [audience, content, conversationMode, title]);

  useEffect(() => () => { if (mediaPreview) URL.revokeObjectURL(mediaPreview); }, [mediaPreview]);

  const canSubmit = title.trim().length > 0 && content.trim().length > 0 && !submitting && !uploading;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      setError("Only image or video files are accepted.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("Media must be 50 MB or smaller.");
      return;
    }
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(file);
    setMediaType(isVideo ? "video" : "image");
    setMediaPreview(URL.createObjectURL(file));
    setError(null);
  };

  const removeMedia = () => {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType(null);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await apiClient.post<PostResponse>("/api/creator/posts", {
        title: title.trim(),
        content: content.trim(),
        conversationMode,
        audience,
      } as PostCreateRequest);

      if (mediaFile) {
        setUploading(true);
        try {
          const uploaded = await apiClient.upload<UploadMediaResponse>(
            `/api/creator/posts/${created.id}/media`,
            mediaFile,
            "file"
          );
          created.mediaUrl = uploaded.publicUrl;
        } catch (uploadError) {
          setCreatedWithoutMedia(created);
          setError(uploadError instanceof ApiError ? `Post published, but media upload failed: ${uploadError.message}` : "Post published, but media upload failed. You can retry by editing the post.");
          setTitle("");
          setContent("");
          removeMedia();
          localStorage.removeItem("whisper_post_draft");
          onCreated(created);
          return;
        } finally {
          setUploading(false);
        }
      }

      setTitle("");
      setContent("");
      localStorage.removeItem("whisper_post_draft");
      removeMedia();
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create post.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setTitle("");
    setContent("");
    setError(null);
    removeMedia();
    if (onCancel) onCancel();
  };

  return (
    <div className="card-surface" style={{ overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontSize: 15, fontWeight: 750, color: "var(--ink)", margin: 0 }}>New Post</h3>
        <button onClick={handleCancel} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "var(--muted)", lineHeight: 1, padding: "0 4px" }}>×</button>
      </div>
      <div style={{ padding: "18px 20px" }}>
        {error && <div role="alert" style={{ marginBottom: 14, padding: "10px 14px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--danger)" }}>{error}{createdWithoutMedia && <div style={{ marginTop: 5, color: "var(--muted)" }}>Published post ID: {createdWithoutMedia.id}</div>}</div>}
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What's this post about?" className="field-input" maxLength={200} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Content</label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={5} placeholder="Write something your audience can respond to…" className="field-textarea" maxLength={5000} />
          <div style={{ marginTop: 5, textAlign: "right", color: "var(--faint)", fontSize: 12 }}>{content.length}/5000</div>
        </div>
        <div style={{ marginBottom: 18 }}>
          <label className="field-label" htmlFor="conversation-mode">Conversation</label>
          <select id="conversation-mode" className="field-input" value={conversationMode} onChange={(event) => setConversationMode(event.target.value as ConversationMode)}>
            {conversationModeOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
          <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 12 }}>{conversationModeOptions.find((option) => option.value === conversationMode)?.detail}</div>
        </div>
        <div style={{ marginBottom: 18 }}>
          <label className="field-label" htmlFor="post-audience">Who can view this post?</label>
          <select id="post-audience" className="field-input" value={audience} onChange={(event) => setAudience(event.target.value as PostAudience)}>
            {postAudienceOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div style={{ marginBottom: 18 }}>
          <div className="field-label" style={{ marginBottom: 8 }}>Media (optional)</div>
          {mediaPreview ? (
            <div style={{ position: "relative", display: "inline-block", maxWidth: "100%" }}>
              {mediaType === "video" ? (
                <video src={mediaPreview} controls style={{ maxWidth: "100%", maxHeight: 200, borderRadius: "var(--radius-sm)", display: "block" }} />
              ) : (
                <img src={mediaPreview} alt="preview" style={{ maxWidth: "100%", maxHeight: 200, borderRadius: "var(--radius-sm)", display: "block" }} />
              )}
              <button
                onClick={removeMedia}
                type="button"
                style={{ position: "absolute", top: 6, right: 6, background: "rgba(0,0,0,.65)", border: "none", borderRadius: "50%", width: 26, height: 26, cursor: "pointer", color: "#fff", fontSize: 16, lineHeight: "26px", textAlign: "center" as const, padding: 0 }}
              >×</button>
            </div>
          ) : (
            <div style={{ position: "relative", display: "inline-flex" }}>
              <span
                className="btn btn-ghost btn-sm"
                style={{ display: "inline-flex", alignItems: "center", gap: 6, pointerEvents: "none" }}
              >
                📎 Attach Image or Video
              </span>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: 0,
                  cursor: "pointer",
                  width: "100%",
                  height: "100%",
                  fontSize: 0,
                }}
              />
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={handleSubmit} disabled={!canSubmit} className="btn btn-primary" style={{ flex: 1 }}>
            {uploading ? "Uploading…" : submitting ? "Publishing…" : "Publish Post"}
          </button>
          <button onClick={handleCancel} className="btn btn-ghost" type="button">Cancel</button>
        </div>
      </div>
    </div>
  );
}
