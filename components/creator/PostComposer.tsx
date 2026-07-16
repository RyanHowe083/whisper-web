"use client";

import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import { conversationModeOptions, postAudienceOptions } from "@/lib/conversation";
import type { ConversationMode, PostAudience, PostCreateRequest, PostResponse } from "@/lib/types/api";
import MediaRenderer from "@/components/media/MediaRenderer";

interface PostComposerProps {
  onCreated: (post: PostResponse) => void;
  onCancel?: () => void;
}

export default function PostComposer({ onCreated, onCancel }: PostComposerProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [conversationMode, setConversationMode] = useState<ConversationMode>("PUBLIC");
  const [audience, setAudience] = useState<PostAudience>("PUBLIC");
  const [media, setMedia] = useState<File[]>([]);
  const [draftPost, setDraftPost] = useState<PostResponse | null>(null);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previews = useMemo(() => media.map((file) => URL.createObjectURL(file)), [media]);

  useEffect(() => {
    const draft = localStorage.getItem("whisper_post_draft");
    if (!draft) return;
    try {
      const parsed = JSON.parse(draft) as { title?: string; content?: string; conversationMode?: ConversationMode; audience?: PostAudience };
      setTitle(parsed.title ?? "");
      setContent(parsed.content ?? "");
      setConversationMode(parsed.conversationMode ?? "PUBLIC");
      setAudience(parsed.audience ?? "PUBLIC");
    } catch { localStorage.removeItem("whisper_post_draft"); }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => localStorage.setItem("whisper_post_draft", JSON.stringify({ title, content, conversationMode, audience })), 300);
    return () => window.clearTimeout(timeout);
  }, [audience, content, conversationMode, title]);

  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const reset = () => {
    setTitle("");
    setContent("");
    setMedia([]);
    setDraftPost(null);
    setUploadedCount(0);
    setError(null);
    localStorage.removeItem("whisper_post_draft");
  };

  const chooseMedia = (files: File[]) => {
    const supported = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
    if (files.some((file) => !supported.has(file.type))) return setError("Choose JPG, PNG, GIF, or WebP images.");
    if (files.some((file) => file.size > 10 * 1024 * 1024)) return setError("Each image must be 10 MB or smaller.");
    if (media.length + files.length > 10) return setError("A carousel can contain up to 10 images.");
    setError(null);
    setMedia([...media, ...files]);
  };

  const move = (index: number, direction: -1 | 1) => {
    if (draftPost) return;
    const target = index + direction;
    if (target < 0 || target >= media.length) return;
    const next = [...media];
    [next[index], next[target]] = [next[target], next[index]];
    setMedia(next);
  };

  const publish = async () => {
    if ((!content.trim() && media.length === 0) || submitting) return;
    setSubmitting(true);
    setError(null);
    let post = draftPost;
    let completed = uploadedCount;
    try {
      if (!post) {
        post = await apiClient.post<PostResponse>("/api/creator/posts", {
          title: title.trim() || (media.length > 1 ? "Photo carousel" : media.length ? "Photo" : content.trim().slice(0, 80)),
          content: content.trim(),
          conversationMode,
          audience,
        } as PostCreateRequest);
        setDraftPost(post);
      }
      for (let index = completed; index < media.length; index += 1) {
        await apiClient.upload(`/api/creator/posts/${post.id}/media`, media[index]);
        completed = index + 1;
        setUploadedCount(completed);
      }
      const published = await apiClient.patch<PostResponse>(`/api/creator/posts/${post.id}/publish`);
      reset();
      onCreated(published);
    } catch (reason) {
      setError(`${post ? "Your draft is safe. " : ""}${reason instanceof ApiError ? reason.message : "The post could not be published."}`);
    } finally { setSubmitting(false); }
  };

  return <div className="card-surface post-composer-card">
    <header><h3>New Post</h3><button type="button" aria-label="Close post composer" onClick={() => { reset(); onCancel?.(); }}><X /></button></header>
    <div className="post-composer-fields">
      {error && <div className="inline-error" role="alert">{error}{draftPost && <button className="btn btn-secondary btn-sm" type="button" disabled={submitting} onClick={() => void publish()}>Retry upload</button>}</div>}
      <label className="field-label">Title <span>Optional</span><input className="field-input" value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="Add a title" /></label>
      <label className="field-label">Caption or text <span>Optional with photos</span><textarea className="field-textarea" value={content} maxLength={5000} rows={5} onChange={(event) => setContent(event.target.value)} placeholder="Share a thought, update, or story…" /></label>
      {previews.length > 0 && <div className="carousel-composer-preview">{previews.map((url, index) => <div key={url}><MediaRenderer src={url} type="image" alt={`Selected image ${index + 1}`} /><span>{index + 1}</span><div><button type="button" disabled={Boolean(draftPost) || index === 0} onClick={() => move(index, -1)} aria-label="Move image earlier"><ChevronLeft /></button><button type="button" disabled={Boolean(draftPost) || index === media.length - 1} onClick={() => move(index, 1)} aria-label="Move image later"><ChevronRight /></button><button type="button" disabled={Boolean(draftPost)} onClick={() => setMedia(media.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove image"><X /></button></div></div>)}</div>}
      {!draftPost && <label className="post-image-picker"><ImagePlus /><span><strong>{media.length ? "Add more photos" : "Add photos"}</strong><small>Up to 10 images · 10 MB each</small></span><input className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => chooseMedia(Array.from(event.target.files ?? []))} /></label>}
      <div className="composer-permission-grid"><label className="field-label">Who can reply?<select className="field-input" value={conversationMode} onChange={(event) => setConversationMode(event.target.value as ConversationMode)}>{conversationModeOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select><small>{conversationModeOptions.find((option) => option.value === conversationMode)?.detail}</small></label><label className="field-label">Who can view?<select className="field-input" value={audience} onChange={(event) => setAudience(event.target.value as PostAudience)}>{postAudienceOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label></div>
      <footer><button className="btn btn-primary" type="button" disabled={(!content.trim() && media.length === 0) || submitting} onClick={() => void publish()}>{submitting ? uploadedCount < media.length ? `Uploading ${uploadedCount + 1}/${media.length}…` : "Publishing…" : "Publish Post"}</button><button className="btn btn-ghost" type="button" onClick={() => { reset(); onCancel?.(); }}>Cancel</button></footer>
    </div>
  </div>;
}
