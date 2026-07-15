"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Film, Plus, Radio, Shield } from "lucide-react";
import MediaRenderer, { ClipPreview } from "@/components/media/MediaRenderer";
import { FormEvent, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, CreatorSearchResponse, LiveSessionResponse } from "@/lib/types/api";
import { isRecordingReady } from "@/lib/live-recording-state";
import ReportDialog from "@/components/safety/ReportDialog";

export default function ClipsPage() {
  return <Suspense fallback={<main className="page-wrap-wide"><div className="feed-loading" role="status">Loading clips…</div></main>}><ClipsPageContent /></Suspense>;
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
    setClips([]);
    try {
      if (sessionId) {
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
      } else {
        const creators = await apiClient.get<CreatorSearchResponse[]>("/api/creators/search?q=");
        const groups = await Promise.all(creators.slice(0, 20).map((creator) =>
          apiClient.get<ClipResponse[]>(`/api/creators/${creator.creatorId}/clips`),
        ));
        setClips(groups.flat().sort((left, right) => new Date(right.publishedAt ?? right.createdAt).getTime() - new Date(left.publishedAt ?? left.createdAt).getTime()));
      }
    } catch (reason) {
      setError(reason instanceof ApiError || reason instanceof Error ? reason.message : "Clips could not be loaded");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => { void load(); }, [load]);

  const createClip = async (event: FormEvent) => {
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
      setError(reason instanceof ApiError ? reason.message : "The clip could not be created");
    } finally {
      setCreating(false);
    }
  };

  const recordingReady = session ? isRecordingReady(session) : false;
  const validRange = endTime > startTime && endTime - startTime <= 300 && endTime <= recordingDuration;

  return <main className="page-wrap-wide afterglow-clips-page">
    <header className="page-header"><div><span className="eyebrow">Whisper</span><h1>{session ? `Clips from ${session.title}` : "Clips"}</h1><p>{session ? "Create and revisit moments from this recording." : "Small moments worth replaying."}</p></div>{session && <button className="btn btn-primary" type="button" disabled={!recordingReady} onClick={() => setEditorOpen(true)}><Plus /> New clip</button>}</header>
    {session && <section className="panel clip-source-panel"><Radio /><div><strong>Recording status</strong><span>{session.status.toLowerCase()}</span></div></section>}
    {session?.playbackUrl && recordingReady && <section className="panel clip-source-playback"><MediaRenderer src={session.playbackUrl} type="video" alt={`${session.title} recording`} fallbackLabel="Recording unavailable" /></section>}
    {error && <div className="studio-error" role="alert"><Shield />{error}<button type="button" onClick={() => void load()}>Retry</button></div>}
    {editorOpen && <form className="panel clip-editor-panel" onSubmit={createClip}><h2>Create clip</h2><label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label><label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} rows={3} /></label><fieldset><legend>Clip range</legend><label>Start in seconds<input type="number" min="0" max={Math.max(0, recordingDuration - 1)} value={startTime} onChange={(event) => setStartTime(Number(event.target.value))} required /></label><label>End in seconds<input type="number" min="1" max={recordingDuration} value={endTime} onChange={(event) => setEndTime(Number(event.target.value))} required /></label><small>Choose between 1 second and 5 minutes within the {recordingDuration}-second recording.</small></fieldset>{!validRange && <p role="alert">Choose a valid clip range within the recording.</p>}<div><button className="btn btn-secondary" type="button" onClick={() => setEditorOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={creating || !title.trim() || !validRange}>{creating ? "Creating…" : "Create clip"}</button></div></form>}
    {loading ? <div className="feed-loading" role="status">Loading clips…</div> : !clips.length ? <section className="empty-state"><Film /><h2>No clips yet</h2><p>{recordingReady ? "Create the first clip from this recording." : "Clips will be available when the recording is ready."}</p></section> : <section className="clip-grid">{clips.map((clip) => <article className="panel clip-report-card" key={clip.id}><Link href={`/clips/${clip.id}`}><ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /><h2>{clip.title}</h2><p>{clip.caption}</p><small>{clip.durationSeconds ? `${clip.durationSeconds}s clip` : clip.status}</small></Link><ReportDialog targetType="CLIP" targetId={clip.id} targetLabel="clip" triggerClassName="safety-report-inline" /></article>)}</section>}
  </main>;
}
