"use client";

import { Film, Upload, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse } from "@/lib/types/api";
import MediaRenderer from "@/components/media/MediaRenderer";

interface Props {
  onCreated: (clip: ClipResponse) => void;
  onCancel?: () => void;
}

export default function ClipComposer({ onCreated, onCancel }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [duration, setDuration] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const preview = useMemo(() => file ? URL.createObjectURL(file) : null, [file]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const choose = (next: File | null) => {
    setError("");
    setDuration(null);
    if (!next) return setFile(null);
    if (!new Set(["video/mp4", "video/webm"]).has(next.type)) return setError("Choose an MP4 or WebM video.");
    if (next.size > 50 * 1024 * 1024) return setError("Clips can be up to 50 MB.");
    const url = URL.createObjectURL(next);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      const seconds = Math.ceil(video.duration);
      if (!Number.isFinite(seconds) || seconds < 1 || seconds > 300) {
        setFile(null);
        setError("Clips must be between 1 second and 5 minutes.");
        return;
      }
      setDuration(seconds);
      setFile(next);
      if (!title.trim()) setTitle(next.name.replace(/\.[^.]+$/, "").slice(0, 200));
    };
    video.onerror = () => { URL.revokeObjectURL(url); setError("This video could not be inspected."); };
    video.src = url;
  };

  const publish = async () => {
    if (!file || !duration || !title.trim()) return;
    setPublishing(true);
    setError("");
    try {
      const clip = await apiClient.uploadForm<ClipResponse>("/api/clips", file, {
        title: title.trim(),
        caption: caption.trim(),
        durationSeconds: String(duration),
      }, {}, setProgress);
      onCreated(clip);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "The clip could not be uploaded. Try again.");
    } finally {
      setPublishing(false);
    }
  };

  return <div className="clip-composer">
    {preview && file ? <div className="clip-composer-preview"><MediaRenderer src={preview} type="video" alt="Selected clip" /><button type="button" onClick={() => { setFile(null); setDuration(null); }} aria-label="Remove video"><X /></button></div> : <label className="clip-upload-zone"><Film /><strong>Upload a short video</strong><span>MP4 or WebM · 1 second to 5 minutes · up to 50 MB</span><input className="sr-only" type="file" accept="video/mp4,video/webm" onChange={(event) => choose(event.target.files?.[0] ?? null)} /></label>}
    <label>Title<input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="Give your Clip a title" /></label>
    <label>Caption<textarea value={caption} maxLength={1000} rows={3} onChange={(event) => setCaption(event.target.value)} placeholder="Add context, a thought, or a story" /></label>
    {duration && <p className="clip-validation">Ready to publish · {formatDuration(duration)}</p>}
    {publishing && <div className="clip-upload-progress" role="status"><span style={{ width: `${progress}%` }} />Uploading {progress}%</div>}
    {error && <p className="upload-error" role="alert">{error}</p>}
    <div className="modal-footer">{onCancel && <button className="secondary-cta" type="button" onClick={onCancel}>Cancel</button>}<button className="gradient-cta" type="button" disabled={publishing || !file || !duration || !title.trim()} onClick={() => void publish()}><Upload />{publishing ? "Publishing…" : "Publish Clip"}</button></div>
  </div>;
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
