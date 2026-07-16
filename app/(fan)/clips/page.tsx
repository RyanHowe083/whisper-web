"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Film, Plus, Radio, Shield, Upload } from "lucide-react";
import MediaRenderer, { ClipPreview } from "@/components/media/MediaRenderer";
import { FormEvent, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, LiveSessionResponse } from "@/lib/types/api";
import { isRecordingReady } from "@/lib/live-recording-state";
import ReportDialog from "@/components/safety/ReportDialog";
import ClipComposer from "@/components/clips/ClipComposer";
import SignInPrompt from "@/components/auth/SignInPrompt";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";

export default function ClipsPage() {
  return <Suspense fallback={<main className="page-wrap-wide"><div className="feed-loading" role="status">Loading Clips…</div></main>}><ClipsPageContent /></Suspense>;
}

function ClipsPageContent() {
  const params = useSearchParams();
  const sessionId = params.get("source") === "live" ? params.get("sessionId") : null;
  const [clips, setClips] = useState<ClipResponse[]>([]);
  const [session, setSession] = useState<LiveSessionResponse | null>(null);
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(30);
  const [creating, setCreating] = useState(false);

  const recordingDuration = useMemo(() => {
    if (!session) return 0;
    if (session.recordingDurationSeconds) return session.recordingDurationSeconds;
    if (!session.startedAt || !session.endedAt) return 0;
    return Math.max(1, Math.floor((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 1000));
  }, [session]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (!sessionId) {
        setClips(await apiClient.get<ClipResponse[]>("/api/clips"));
        return;
      }
      const [sessions, ownProfile] = await Promise.all([
        apiClient.get<LiveSessionResponse[]>("/api/creator/live"),
        apiClient.get<CreatorProfileResponse>("/api/creator/profile"),
      ]);
      const source = sessions.find((item) => item.id === sessionId);
      if (!source) throw new Error("This live recording is unavailable");
      setSession(source);
      setProfile(ownProfile);
      const duration = source.recordingDurationSeconds ?? (source.startedAt && source.endedAt
        ? Math.max(1, Math.floor((new Date(source.endedAt).getTime() - new Date(source.startedAt).getTime()) / 1000))
        : 30);
      setStartTime(0);
      setEndTime(Math.min(30, duration));
      const items = await apiClient.get<ClipResponse[]>(`/api/creators/${source.creatorId}/clips`);
      setClips(items.filter((item) => item.sourceLiveSessionId === sessionId));
    } catch (reason) {
      setError(reason instanceof ApiError || reason instanceof Error ? reason.message : "Clips could not be loaded");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => { void load(); }, [load]);

  const createReplayClip = async (event: FormEvent) => {
    event.preventDefault();
    if (!session || !profile || !title.trim() || endTime <= startTime) return;
    setCreating(true);
    setError("");
    try {
      const clip = await apiClient.post<ClipResponse>("/api/host/clips", {
        sourceCreatorId: profile.id,
        sourceLiveSessionId: session.id,
        title: title.trim(),
        caption: caption.trim() || null,
        startTimeSeconds: startTime,
        endTimeSeconds: endTime,
      });
      setClips((items) => [clip, ...items]);
      setTitle("");
      setCaption("");
      setEditorOpen(false);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "The Clip could not be created");
    } finally {
      setCreating(false);
    }
  };

  const recordingReady = session ? isRecordingReady(session) : false;
  const validRange = endTime > startTime && endTime - startTime <= 300 && endTime <= recordingDuration;
  const signedIn = Boolean(getAuthState().userId || process.env.NODE_ENV === "development" && getDevIdentity().userId);
  const openUpload = () => signedIn ? setUploadOpen(true) : setSignInOpen(true);

  return <main className="page-wrap-wide afterglow-clips-page">
    <header className="page-header"><div><span className="eyebrow">Watch · create · share</span><h1>{session ? `Clips from ${session.title}` : "Clips"}</h1><p>{session ? "Turn the best moments from this replay into a short video." : "Short videos from people and creators across Whisper."}</p></div><div className="clip-header-actions">{session ? <button className="btn btn-primary" type="button" disabled={!recordingReady} onClick={() => setEditorOpen(true)}><Plus /> Replay Clip</button> : <button className="btn btn-primary" type="button" onClick={openUpload}><Upload /> Create Clip</button>}</div></header>
    {session && <section className="panel clip-source-panel"><Radio /><div><strong>Replay ready</strong><span>{session.status.toLowerCase()}</span></div></section>}
    {session?.playbackUrl && recordingReady && <section className="panel clip-source-playback"><MediaRenderer src={session.playbackUrl} type="video" alt={`${session.title} recording`} fallbackLabel="Recording unavailable" /></section>}
    {error && <div className="studio-error" role="alert"><Shield />{error}<button type="button" onClick={() => void load()}>Retry</button></div>}
    {uploadOpen && <section className="panel clip-upload-panel"><div className="clip-section-heading"><span className="eyebrow">New Clip</span><h2>Share a short video</h2></div><ClipComposer onCancel={() => setUploadOpen(false)} onCreated={(clip) => { setClips((items) => [clip, ...items]); setUploadOpen(false); }} /></section>}
    {editorOpen && <form className="panel clip-editor-panel" onSubmit={createReplayClip}><h2>Create a replay Clip</h2><label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label><label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} rows={3} /></label><fieldset><legend>Clip range</legend><label>Start in seconds<input type="number" min="0" max={Math.max(0, recordingDuration - 1)} value={startTime} onChange={(event) => setStartTime(Number(event.target.value))} required /></label><label>End in seconds<input type="number" min="1" max={recordingDuration} value={endTime} onChange={(event) => setEndTime(Number(event.target.value))} required /></label><small>Choose between 1 second and 5 minutes within the {recordingDuration}-second replay.</small></fieldset>{!validRange && <p role="alert">Choose a valid Clip range within the replay.</p>}<div><button className="btn btn-secondary" type="button" onClick={() => setEditorOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={creating || !title.trim() || !validRange}>{creating ? "Creating…" : "Create Clip"}</button></div></form>}
    {loading ? <div className="feed-loading" role="status">Loading Clips…</div> : !clips.length ? <section className="empty-state clips-empty"><Film /><h2>No Clips yet</h2><p>{recordingReady ? "Create the first Clip from this replay." : "Upload a short video or create one from a live replay."}</p>{!session && <button className="btn btn-primary" type="button" onClick={openUpload}><Upload /> Create Clip</button>}</section> : <section className="short-video-feed">{clips.map((clip) => <article className="short-video-card" key={clip.id}><Link className="short-video-media" href={`/clips/${clip.id}`}><ClipPreview playable videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /></Link><div className="short-video-copy"><div><span className="clip-origin">{clip.sourceType === "LIVE_REPLAY" ? <><Radio /> From live</> : <><Upload /> Uploaded Clip</>}</span><h2>{clip.title}</h2>{clip.caption && <p>{clip.caption}</p>}<small>{clip.creatorDisplayName ?? "Whisper member"}{typeof clip.viewCount === "number" ? ` · ${clip.viewCount.toLocaleString()} views` : ""}</small></div><ReportDialog targetType="CLIP" targetId={clip.id} targetLabel="Clip" triggerClassName="safety-report-inline" /></div></article>)}</section>}
    {signInOpen && <SignInPrompt action="create a Clip" close={() => setSignInOpen(false)} />}
  </main>;
}
