"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { PostCreateRequest, PostResponse } from "@/lib/types/api";

interface PostComposerProps {
  onCreated: (post: PostResponse) => void;
  onCancel?: () => void;
}

export default function PostComposer({ onCreated, onCancel }: PostComposerProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    title.trim().length > 0 && content.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const body: PostCreateRequest = { title: title.trim(), content: content.trim() };
      const created = await apiClient.post<PostResponse>("/api/creator/posts", body);
      setTitle("");
      setContent("");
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
    if (onCancel) onCancel();
  };

  return (
    <div className="card-surface" style={{ overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontSize: 15, fontWeight: 750, color: "var(--ink)", margin: 0 }}>New Post</h3>
        <button onClick={handleCancel} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "var(--muted)", lineHeight: 1, padding: "0 4px" }}>×</button>
      </div>
      <div style={{ padding: "18px 20px" }}>
        {error && <div style={{ marginBottom: 14, padding: "10px 14px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--danger)" }}>{error}</div>}
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What's this post about?" className="field-input" />
        </div>
        <div style={{ marginBottom: 18 }}>
          <label className="field-label">Content</label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={5} placeholder="Write something your audience can whisper about…" className="field-textarea" />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={handleSubmit} disabled={!canSubmit} className="btn btn-primary" style={{ flex: 1 }}>
            {submitting ? "Publishing…" : "Publish Post"}
          </button>
          <button onClick={handleCancel} className="btn btn-ghost">Cancel</button>
        </div>
      </div>
    </div>
  );
}
