"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock3, Film, Home, MessageCircle, Radio, Save } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, LiveSessionResponse, PostResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";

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

  useEffect(() => {
    let active = true;
    void apiClient.get<LiveSessionResponse[]>("/api/creator/live").then(async (sessions) => {
      const owned = sessions.find((item) => item.id === sessionId);
      if (!owned) { router.replace(`/live/${encodeURIComponent(sessionId)}`); return; }
      if (active) { setSession(owned); if (owned.savedPostId) setSavedPost({ id: owned.savedPostId, creatorId: owned.creatorId, title: owned.title, content: "", mediaUrl: null, published: true, createdAt: owned.endedAt ?? owned.createdAt, publishedAt: owned.endedAt, conversationMode: "PUBLIC", audience: "PUBLIC", scheduledAt: null }); }
      const creatorClips = await apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(owned.creatorId)}/clips`).catch(() => []);
      if (active) setClips(creatorClips.filter((clip) => clip.sourceLiveSessionId === sessionId));
    }).catch((caught) => { if (active) setError(caught instanceof ApiError ? caught.message : "The stream summary could not be loaded."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router, sessionId]);

  useEffect(() => {
    if (!session || !["FINALIZING", "IMPORTING", "PROCESSING"].includes(session.recordingStatus ?? "")) return;
    const timer = window.setInterval(() => {
      void apiClient.get<LiveSessionResponse[]>("/api/creator/live").then((sessions) => {
        const refreshed = sessions.find((item) => item.id === sessionId);
        if (refreshed) setSession(refreshed);
      }).catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [session, sessionId]);

  const duration = useMemo(() => durationBetween(session?.startedAt ?? null, session?.endedAt ?? null), [session]);
  const saveAsPost = async () => {
    if (saving || savedPost) return;
    setSaving(true); setError("");
    try { setSavedPost(await apiClient.post<PostResponse>(`/api/v1/live/sessions/${sessionId}/posts`)); }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : "The stream could not be saved as a post."); }
    finally { setSaving(false); }
  };

  if (loading) return <main className="summary-loading"><LoadingSpinner /></main>;
  if (!session) return <main className="summary-loading"><strong>Summary unavailable</strong><span>{error}</span><Link className="btn btn-secondary" href="/">Return home</Link></main>;
  const recordingReady = session.recordingStatus === "READY";

  return <main className="post-stream-summary">
    <section className="summary-hero"><span className="summary-check"><CheckCircle2 /></span><span className="eyebrow">Broadcast ended</span><h1>{session.title}</h1><p>Your session ended successfully. Recording actions reflect the provider&apos;s current processing state.</p></section>
    {error && <div className="studio-error" role="alert">{error}</div>}
    <section className="summary-metrics card"><div><Clock3 /><span><strong>{duration}</strong><small>Total duration</small></span></div><div><MessageCircle /><span><strong>{session.whisperCount}</strong><small>Creator-only replies</small></span></div><div><Film /><span><strong>{clips.length}</strong><small>Published clips</small></span></div><div><Radio /><span><strong>Ended</strong><small>Session status</small></span></div></section>
    <section className="summary-details card"><h2>Stream details</h2><dl><div><dt>Started</dt><dd>{session.startedAt ? new Date(session.startedAt).toLocaleString() : "Unavailable"}</dd></div><div><dt>Ended</dt><dd>{session.endedAt ? new Date(session.endedAt).toLocaleString() : "Unavailable"}</dd></div><div><dt>Peak viewers</dt><dd>Unavailable</dd></div><div><dt>Recording</dt><dd>{session.recordingStatus ?? "Unavailable"}</dd></div><div><dt>Reactions</dt><dd>Unavailable</dd></div><div><dt>New followers</dt><dd>Unavailable</dd></div></dl></section>
    <section className="summary-actions"><button type="button" className="btn btn-primary" onClick={() => void saveAsPost()} disabled={saving || !!savedPost || !recordingReady}><Save />{savedPost ? "Saved as post" : saving ? "Saving…" : recordingReady ? "Save as post" : "Recording processing"}</button>{savedPost && <Link className="btn btn-secondary" href={`/c/${savedPost.creatorId}/p/${savedPost.id}`}>View post</Link>}<Link className="btn btn-secondary" href={`/clips?source=live&sessionId=${encodeURIComponent(sessionId)}`}><Film /> Open clips</Link><Link className="btn btn-secondary" href="/creator/live"><Radio /> Go live again</Link><Link className="btn btn-ghost" href="/"><Home /> Return home</Link></section>
  </main>;
}
