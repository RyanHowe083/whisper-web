"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock3, Film, Home, MessageCircle, Radio, RefreshCw, Save } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import MediaRenderer from "@/components/media/MediaRenderer";
import type { ClipResponse, LiveSessionResponse, PostResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { loadLiveRecording, removeLiveRecording } from "@/lib/live-recording-store";
import { uploadLiveRecording } from "@/lib/live-recording-upload";
import { isRecordingProcessing, isRecordingReady } from "@/lib/live-recording-state";

function durationBetween(startedAt: string | null, endedAt: string | null) {
  if (!startedAt || !endedAt) return "Unavailable";
  const seconds = Math.max(0, Math.floor((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const remainder = seconds % 60;
  return hours ? `${hours}h ${minutes}m ${remainder}s` : `${minutes}m ${remainder}s`;
}

export default function PostStreamSummary({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<LiveSessionResponse | null>(null);
  const [clips, setClips] = useState<ClipResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedPost, setSavedPost] = useState<PostResponse | null>(null);
  const [error, setError] = useState("");
  const [clipError, setClipError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const loadClips = useCallback(async (creatorId: string) => {
    try {
      const creatorClips = await apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/clips`);
      setClips(creatorClips.filter((clip) => clip.sourceLiveSessionId === sessionId));
      setClipError("");
    } catch (caught) {
      setClipError(caught instanceof ApiError ? caught.message : "Published clips could not be loaded.");
    }
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    void apiClient.get<LiveSessionResponse[]>("/api/creator/live").then(async (sessions) => {
      const owned = sessions.find((item) => item.id === sessionId);
      if (!owned) {
        router.replace(`/live/${encodeURIComponent(sessionId)}`);
        return;
      }
      if (active) setSession(owned);
      if (active) await loadClips(owned.creatorId);
    }).catch((caught) => {
      if (active) setError(caught instanceof ApiError ? caught.message : "The stream summary could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [loadClips, router, sessionId]);

  useEffect(() => {
    if (!session || !isRecordingProcessing(session)) return;
    const timer = window.setInterval(() => {
      void apiClient.get<LiveSessionResponse[]>("/api/creator/live").then((sessions) => {
        const refreshed = sessions.find((item) => item.id === sessionId);
        if (refreshed) {
          setSession(refreshed);
          setError("");
        }
      }).catch((caught) => setError(caught instanceof ApiError ? caught.message : "Recording status could not be refreshed."));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [session, sessionId]);

  const duration = useMemo(
    () => durationBetween(session?.startedAt ?? null, session?.endedAt ?? null),
    [session],
  );

  const saveAsPost = async () => {
    if (saving || savedPost || session?.savedPostId) return;
    setSaving(true);
    setError("");
    try {
      const post = await apiClient.post<PostResponse>(`/api/v1/live/sessions/${sessionId}/posts`);
      setSavedPost(post);
      setSession((current) => current ? { ...current, savedPostId: post.id, status: "PUBLISHED" } : current);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The stream could not be saved as a post.");
    } finally {
      setSaving(false);
    }
  };

  const retryRecording = async () => {
    if (retrying) return;
    setRetrying(true);
    setUploadProgress(0);
    setError("");
    try {
      const recording = await loadLiveRecording(sessionId);
      if (!recording) throw new Error("The browser recording is no longer available on this device.");
      const ready = await uploadLiveRecording(sessionId, recording, setUploadProgress);
      setSession(ready);
      await removeLiveRecording(sessionId);
    } catch (caught) {
      setError(caught instanceof ApiError || caught instanceof Error ? caught.message : "The recording upload could not be retried.");
    } finally {
      setRetrying(false);
    }
  };

  if (loading) return <main className="summary-loading"><LoadingSpinner /></main>;
  if (!session) return <main className="summary-loading"><strong>Summary unavailable</strong><span>{error}</span><Link className="btn btn-secondary" href="/">Return home</Link></main>;

  const recordingReady = isRecordingReady(session);
  const recordingFailed = session.status === "FAILED";
  const postId = savedPost?.id ?? session.savedPostId;
  const progress = retrying ? uploadProgress : session.processingProgress;

  return <main className="post-stream-summary">
    <section className="summary-hero"><span className={`summary-check ${recordingFailed ? "failed" : ""}`}>{recordingFailed ? <AlertTriangle /> : <CheckCircle2 />}</span><span className="eyebrow">Broadcast ended</span><h1>{session.title}</h1><p>{recordingFailed ? "The broadcast ended, but its protected recording still needs to be uploaded." : recordingReady ? "Your protected recording is ready to replay, publish, or clip." : "Your protected recording is being finalized."}</p></section>
    {error && <div className="studio-error" role="alert">{error}</div>}
    {clipError && <div className="studio-error" role="alert">{clipError}<button type="button" onClick={() => void loadClips(session.creatorId)}>Retry</button></div>}
    {(isRecordingProcessing(session) || retrying) && <section className="recording-progress" role="status"><strong>{retrying ? `Uploading protected recording: ${uploadProgress}%` : `Processing protected recording: ${session.processingProgress}%`}</strong><progress max="100" value={progress}>{progress}%</progress></section>}
    {recordingFailed && <section className="summary-recording-error card"><AlertTriangle /><div><h2>Recording finalization failed</h2><p>{session.recordingError ?? "Retry the recording upload from the browser that hosted this stream."}</p><button className="btn btn-primary" type="button" disabled={retrying} onClick={() => void retryRecording()}><RefreshCw className={retrying ? "spin" : ""} />{retrying ? "Retrying upload" : "Retry recording upload"}</button></div></section>}
    {recordingReady && session.playbackUrl && <section className="summary-playback card"><h2>Saved recording</h2><MediaRenderer src={session.playbackUrl} type="video" alt={`${session.title} recording`} fallbackLabel="Recording unavailable" /></section>}
    <section className="summary-metrics card"><div><Clock3 /><span><strong>{duration}</strong><small>Total duration</small></span></div><div><MessageCircle /><span><strong>{session.whisperCount}</strong><small>Creator-only replies</small></span></div><div><Film /><span><strong>{clips.length}</strong><small>Published clips</small></span></div><div><Radio /><span><strong>{session.status.toLowerCase()}</strong><small>Session status</small></span></div></section>
    <section className="summary-details card"><h2>Stream details</h2><dl><div><dt>Started</dt><dd>{session.startedAt ? new Date(session.startedAt).toLocaleString() : "Unavailable"}</dd></div><div><dt>Ended</dt><dd>{session.endedAt ? new Date(session.endedAt).toLocaleString() : "Unavailable"}</dd></div><div><dt>Peak viewers</dt><dd>Unavailable</dd></div><div><dt>Recording</dt><dd>{session.recordingStatus ?? "Unavailable"}</dd></div><div><dt>Reactions</dt><dd>Unavailable</dd></div><div><dt>New followers</dt><dd>Unavailable</dd></div></dl></section>
    <section className="summary-actions"><button type="button" className="btn btn-primary" onClick={() => void saveAsPost()} disabled={saving || !!postId || !recordingReady}><Save />{postId ? "Saved as post" : saving ? "Saving…" : recordingReady ? "Save as post" : "Recording processing"}</button>{postId && <Link className="btn btn-secondary" href={`/c/${session.creatorId}/p/${postId}`}>View post</Link>}{recordingReady && <Link className="btn btn-secondary" href={`/clips?source=live&sessionId=${encodeURIComponent(sessionId)}`}><Film /> Open clips</Link>}<Link className="btn btn-secondary" href="/creator/live"><Radio /> Go live again</Link><Link className="btn btn-ghost" href="/"><Home /> Return home</Link></section>
  </main>;
}
