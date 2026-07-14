"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Check, ChevronDown, Clock3, Eye, HeartPulse, MessageCircle, Radio, Sparkles, Wifi, WifiOff, X } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CreatorProfileResponse, LiveSessionResponse, LiveWhisperResponse } from "@/lib/types/api";
import BroadcasterMedia, { type BroadcasterMediaHandle } from "@/components/live/BroadcasterMedia";
import EndStreamDialog from "@/components/live/EndStreamDialog";
import { livePreferencesKey, type LiveDevicePreferences } from "@/components/live/LiveSetupPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { loadLiveRecording, removeLiveRecording, saveLiveRecording, type StoredLiveRecording } from "@/lib/live-recording-store";
import { uploadLiveRecording } from "@/lib/live-recording-upload";
import { canRetryRecording, shouldLeaveLiveStudio } from "@/lib/live-recording-state";

type ConnectionHealth = "Excellent" | "Good" | "Unstable" | "Reconnecting" | "Offline";
type PanelTab = "private" | "activity";

function formatDuration(startedAt: string | null, now: number) {
  if (!startedAt) return "00:00";
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const remainder = seconds % 60;
  return hours ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}` : `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export default function BroadcasterStudio({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const endingRef = useRef(false);
  const mediaRef = useRef<BroadcasterMediaHandle>(null);
  const pendingRecordingRef = useRef<StoredLiveRecording | null>(null);
  const [session, setSession] = useState<LiveSessionResponse | null>(null);
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [whispers, setWhispers] = useState<LiveWhisperResponse[]>([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [health, setHealth] = useState<ConnectionHealth>("Reconnecting");
  const [events, setEvents] = useState<Array<{ id: string; message: string; time: string }>>([]);
  const [tab, setTab] = useState<PanelTab>("private");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [showHealth, setShowHealth] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const [queueError, setQueueError] = useState("");
  const [pollError, setPollError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);

  const preferences = useMemo<LiveDevicePreferences>(() => {
    if (typeof window === "undefined") return { cameraId: "", microphoneId: "", cameraEnabled: true, microphoneEnabled: true };
    const stored = sessionStorage.getItem(livePreferencesKey(sessionId));
    if (!stored) return { cameraId: "", microphoneId: "", cameraEnabled: true, microphoneEnabled: true };
    try { return JSON.parse(stored) as LiveDevicePreferences; } catch { return { cameraId: "", microphoneId: "", cameraEnabled: true, microphoneEnabled: true }; }
  }, [sessionId]);

  const addEvent = useCallback((message: string) => {
    setEvents((current) => [{ id: crypto.randomUUID(), message, time: new Date().toISOString() }, ...current].slice(0, 40));
  }, []);

  const loadPrivateReplies = useCallback(async () => {
    try {
      setWhispers(await apiClient.get<LiveWhisperResponse[]>(`/api/creator/live/${sessionId}/whispers`));
      setQueueError("");
    } catch (caught) {
      setQueueError(caught instanceof ApiError ? caught.message : "Creator-only replies could not be refreshed.");
    }
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiClient.get<LiveSessionResponse[]>("/api/creator/live"),
      apiClient.get<CreatorProfileResponse>("/api/creator/profile"),
    ]).then(async ([sessions, creator]) => {
      if (!active) return;
      const owned = sessions.find((item) => item.id === sessionId);
      if (!owned) {
        router.replace(`/live/${encodeURIComponent(sessionId)}`);
        return;
      }
      setProfile(creator);
      if (shouldLeaveLiveStudio(owned)) {
        router.replace(`/live/${encodeURIComponent(sessionId)}/summary`);
        return;
      }
      if (owned.status === "SCHEDULED") {
        setStarting(true);
        const started = await apiClient.patch<LiveSessionResponse>(`/api/creator/live/${sessionId}/start`);
        if (!active) return;
        setSession(started);
        addEvent("Stream started");
      } else {
        setSession(owned);
        addEvent("Studio reconnected to the active session");
      }
      await loadPrivateReplies();
    }).catch((caught) => {
      if (active) setError(caught instanceof ApiError ? caught.message : "The studio could not load this session.");
    }).finally(() => {
      if (active) { setStarting(false); setLoading(false); }
    });
    return () => { active = false; };
  }, [addEvent, loadPrivateReplies, router, sessionId]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    const poll = window.setInterval(() => {
      void loadPrivateReplies();
      void apiClient.get<{ count: number }>(`/api/creator/live/${sessionId}/viewers`)
        .then((response) => { setViewerCount(response.count); setPollError(""); })
        .catch((caught) => setPollError(caught instanceof ApiError ? caught.message : "Viewer count could not be refreshed."));
    }, 5000);
    return () => { window.clearInterval(timer); window.clearInterval(poll); };
  }, [loadPrivateReplies, session, sessionId]);

  const duration = formatDuration(session?.startedAt ?? null, now);

  const updateWhisper = async (whisperId: string, status: string) => {
    try {
      const updated = await apiClient.patch<LiveWhisperResponse>(`/api/creator/live/${sessionId}/whispers/${whisperId}/status`, { status });
      setWhispers((current) => current.map((item) => item.id === updated.id ? updated : item));
      addEvent(`Private reply marked ${status.toLowerCase().replaceAll("_", " ")}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The message could not be updated.");
    }
  };

  const endStream = async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    setEnding(true);
    setError("");
    try {
      const ended = await apiClient.patch<LiveSessionResponse>(`/api/creator/live/${sessionId}/end`);
      setSession(ended);
      let recording: StoredLiveRecording | null = null;
      if (ended.recordingEnabled) {
        const captured = await mediaRef.current?.stopAndGetRecording();
        if (!captured) throw new Error("The browser recording could not be finalized.");
        recording = {
          ...captured,
          idempotencyKey: crypto.randomUUID(),
        };
        pendingRecordingRef.current = recording;
        mediaRef.current?.stopBroadcast();
        await saveLiveRecording(sessionId, recording);
      }
      if (!recording) mediaRef.current?.stopBroadcast();
      if (recording) {
        setUploadProgress(1);
        const ready = await uploadLiveRecording(sessionId, recording, setUploadProgress);
        setSession(ready);
        await removeLiveRecording(sessionId);
        pendingRecordingRef.current = null;
      }
      sessionStorage.removeItem(livePreferencesKey(sessionId));
      router.replace(`/live/${encodeURIComponent(sessionId)}/summary`);
    } catch (caught) {
      endingRef.current = false;
      setEnding(false);
      setShowEnd(false);
      setError(caught instanceof ApiError ? caught.message : "The stream could not be ended. Try again.");
    }
  };

  const retryRecordingUpload = async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    setEnding(true);
    setError("");
    try {
      const recording = pendingRecordingRef.current ?? await loadLiveRecording(sessionId);
      if (!recording) throw new Error("The browser recording is no longer available on this device.");
      const ready = await uploadLiveRecording(sessionId, recording, setUploadProgress);
      setSession(ready);
      await removeLiveRecording(sessionId);
      pendingRecordingRef.current = null;
      sessionStorage.removeItem(livePreferencesKey(sessionId));
      router.replace(`/live/${encodeURIComponent(sessionId)}/summary`);
    } catch (caught) {
      endingRef.current = false;
      setEnding(false);
      setError(caught instanceof ApiError || caught instanceof Error ? caught.message : "The recording upload could not be retried.");
    }
  };

  if (loading || starting) return <main className="studio-loading"><LoadingSpinner /><strong>Preparing your studio</strong><span>The session is created only once.</span></main>;
  if (!session || !profile) return <main className="studio-loading"><WifiOff /><strong>Studio unavailable</strong><span>{error || "This session could not be opened."}</span><button className="btn btn-secondary" type="button" onClick={() => router.push("/creator/live")}>Return to setup</button></main>;

  return <main className="broadcaster-studio">
    <header className="studio-header"><button className="studio-brand" type="button" onClick={() => setShowEnd(true)} aria-label="Leave studio"><span className="brand-mark" />Whisper</button><div className="studio-session-title"><span className="live-badge">LIVE</span><span><strong>{session.title}</strong><small><Clock3 /> <time aria-label={`Stream duration ${duration}`}>{duration}</time></small></span></div><div className="studio-status"><span className={`health-indicator ${health.toLowerCase()}`}>{health === "Offline" ? <WifiOff /> : <Wifi />}<span>{health}</span></span><span className="studio-viewers"><Eye /> {viewerCount}</span><button className="end-stream-button" type="button" onClick={() => setShowEnd(true)}>End stream</button></div></header>
    {error && <div className="studio-error" role="alert">{error}{canRetryRecording(session) ? <button type="button" onClick={() => void retryRecordingUpload()}>Retry recording upload</button> : <button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X /></button>}</div>}
    {ending && <div className="recording-progress" role="status"><strong>{uploadProgress > 0 ? `Uploading protected recording: ${uploadProgress}%` : "Finalizing browser recording"}</strong><progress max="100" value={uploadProgress || 5}>{uploadProgress || 5}%</progress></div>}
    {pollError && <div className="studio-error" role="alert">{pollError}</div>}
    <div className="studio-workspace"><div className="studio-main-column"><BroadcasterMedia ref={mediaRef} sessionId={sessionId} creatorId={session.creatorId} creatorName={profile.displayName} avatarUrl={profile.avatarUrl} preferences={preferences} recordingEnabled={session.recordingEnabled} onHealthChange={setHealth} onEvent={addEvent} /><button className="stream-health-toggle" type="button" onClick={() => setShowHealth((value) => !value)} aria-expanded={showHealth}><span><HeartPulse /> Stream health</span><span>{health}<ChevronDown /></span></button>{showHealth && <section className="stream-health-panel"><dl><div><dt>Connection</dt><dd>{health}</dd></div><div><dt>Session duration</dt><dd>{duration}</dd></div><div><dt>Current viewers</dt><dd>{viewerCount}</dd></div><div><dt>Bitrate</dt><dd>Unavailable</dd></div><div><dt>Dropped frames</dt><dd>Unavailable</dd></div><div><dt>Recording</dt><dd>{session.recordingEnabled ? "Recording privately" : "Disabled"}</dd></div></dl></section>}</div>
      <aside className="studio-interaction-panel"><div className="studio-panel-tabs" role="tablist" aria-label="Live interactions"><button role="tab" aria-selected={tab === "private"} className={tab === "private" ? "active" : ""} onClick={() => setTab("private")}><MessageCircle /> Just for You{whispers.filter((item) => item.status === "WAITING").length > 0 && <i>{whispers.filter((item) => item.status === "WAITING").length}</i>}</button><button role="tab" aria-selected={tab === "activity"} className={tab === "activity" ? "active" : ""} onClick={() => setTab("activity")}><Activity /> Activity</button></div>
        {tab === "private" && <div className="studio-private-list">{queueError && <div className="studio-error" role="alert">{queueError}<button type="button" onClick={() => void loadPrivateReplies()}>Retry</button></div>}{whispers.length === 0 && !queueError ? <div className="studio-panel-empty"><Sparkles /><strong>No creator-only replies yet</strong><span>Private live replies will appear here without exposing anonymous identity.</span></div> : whispers.map((whisper) => <article key={whisper.id} className={whisper.status === "WAITING" ? "unread" : ""}><header><span>Private sender</span><time>{new Date(whisper.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></header><p>{whisper.message}</p><footer><span>{whisper.status.toLowerCase().replaceAll("_", " ")}</span>{whisper.status === "WAITING" && <div><button type="button" onClick={() => void updateWhisper(whisper.id, "ANSWERED")} aria-label="Mark answered"><Check /></button><button type="button" onClick={() => void updateWhisper(whisper.id, "FEATURED")} aria-label="Feature reply"><Sparkles /></button><button type="button" onClick={() => void updateWhisper(whisper.id, "DISMISSED")} aria-label="Dismiss reply"><X /></button></div>}</footer></article>)}</div>}
        {tab === "activity" && <div className="studio-activity-list">{events.length === 0 ? <div className="studio-panel-empty"><Activity /><strong>No activity yet</strong><span>Connection and control changes will appear here.</span></div> : events.map((event) => <article key={event.id}><Radio /><span><strong>{event.message}</strong><time>{new Date(event.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></span></article>)}</div>}
      </aside>
    </div>
    {showEnd && <EndStreamDialog duration={duration} viewerCount={viewerCount} ending={ending} onCancel={() => setShowEnd(false)} onConfirm={() => void endStream()} />}
  </main>;
}
