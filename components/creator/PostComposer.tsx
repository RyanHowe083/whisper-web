"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { PostCreateRequest, PostResponse } from "@/lib/types/api";

interface PostComposerProps {
  onCreated: (post: PostResponse) => void;
}

export default function PostComposer({ onCreated }: PostComposerProps) {
  const [open, setOpen] = useState(false);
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
      const body: PostCreateRequest = {
        title: title.trim(),
        content: content.trim(),
      };
      const created = await apiClient.post<PostResponse>(
        "/api/creator/posts",
        body
      );
      setTitle("");
      setContent("");
      setOpen(false);
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to create post.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setTitle("");
    setContent("");
    setError(null);
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          padding: "var(--space-sm) var(--space-xl)",
          background: "var(--color-primary)",
          color: "#fff",
          border: "none",
          borderRadius: "var(--radius-md)",
          fontSize: "var(--font-base)",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        + New Post
      </button>
    );
  }

  const fieldLabelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "var(--font-base)",
    fontWeight: 600,
    color: "var(--color-text-secondary)",
    marginBottom: "var(--space-xs)",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "var(--space-sm) var(--space-md)",
    border: "1px solid var(--color-border)",
    borderRadius: "var(--radius-md)",
    fontSize: "var(--font-md)",
    lineHeight: "var(--line-normal)",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        padding: "var(--space-xl)",
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        marginBottom: "var(--space-2xl)",
      }}
    >
      <h3
        style={{
          fontSize: "var(--font-lg)",
          fontWeight: 700,
          color: "var(--color-text)",
          margin: 0,
          marginBottom: "var(--space-xl)",
        }}
      >
        Create Post
      </h3>

      {error && (
        <div
          style={{
            padding: "var(--space-sm) var(--space-md)",
            background: "var(--color-error-light)",
            border: "1px solid var(--color-error-border)",
            borderRadius: "var(--radius-md)",
            color: "var(--color-error)",
            fontSize: "var(--font-base)",
            marginBottom: "var(--space-md)",
          }}
        >
          {error}
        </div>
      )}

      <div style={{ marginBottom: "var(--space-lg)" }}>
        <label style={fieldLabelStyle}>Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What's this post about?"
          style={inputStyle}
        />
      </div>

      <div style={{ marginBottom: "var(--space-xl)" }}>
        <label style={fieldLabelStyle}>Content</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={5}
          placeholder="Write something your audience can whisper about…"
          style={{ ...inputStyle, resize: "vertical" }}
        />
      </div>

      <div style={{ display: "flex", gap: "var(--space-sm)" }}>
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          style={{
            flex: 1,
            padding: "var(--space-sm) var(--space-lg)",
            background: canSubmit
              ? "var(--color-primary)"
              : "var(--color-border)",
            color: canSubmit ? "#fff" : "var(--color-text-faint)",
            border: "none",
            borderRadius: "var(--radius-md)",
            fontSize: "var(--font-base)",
            fontWeight: 600,
            cursor: canSubmit ? "pointer" : "not-allowed",
          }}
        >
          {submitting ? "Publishing…" : "Publish Post"}
        </button>
        <button
          onClick={handleCancel}
          disabled={submitting}
          style={{
            padding: "var(--space-sm) var(--space-lg)",
            background: "var(--color-border-light)",
            color: "var(--color-text-secondary)",
            border: "none",
            borderRadius: "var(--radius-md)",
            fontSize: "var(--font-base)",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

