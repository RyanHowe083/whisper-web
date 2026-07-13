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
      if (!owned) {
        router.replace(`/live/${encodeURIComponent(sessionId)}`);
        return;
      }
      if (active) setSession(owned);
      try {
        const creatorClips = await apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(owned.creatorId)}/clips`);
        if (active) setClips(creatorClips.filter((clip) => clip.sourceLiveSessionId === sessionId));
      } catch { }
    }).catch((caught) => {
      if (active) setError(caught instanceof ApiError ? caught.message : "The stream summary could not be loaded.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router, sessionId]);

  const duration = useMemo(() => durationBetween(session?.startedAt ?? null, session?.endedAt ?? null), [session]);

  const saveAsPost = async () => {
    if (saving || savedPost) return;
    setSaving(true);
    setError("");
    try { setSavedPost(await apiClient.post<PostResponse>(`/api/creator/live/${sessionId}/save-as-post`)); }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : "The stream could not be saved as a post."); }
    finally { setSaving(false); }
  };

  if (loading) return <main className="summary-loading"><LoadingSpinner /></main>;
  if (!session) return <main className="summary-loading"><strong>Summary unavailable</strong><span>{error}</span><Link className="btn btn-secondary" href="/">Return home</Link></main>;

  return <main className="post-stream-summary"><section className="summary-hero"><span className="summary-check"><CheckCircle2 /></span><span className="eyebrow">Broadcast ended</span><h1>{session.title}</h1><p>Your session ended successfully. Only data currently available from the stream provider is shown below.</p></section>{error && <div className="studio-error" role="alert">{error}</div>}<section className="summary-metrics card"><div><Clock3 /><span><strong>{duration}</strong><small>Total duration</small></span></div><div><MessageCircle /><span><strong>{session.whisperCount}</strong><small>Creator-only replies</small></span></div><div><Film /><span><strong>{clips.length}</strong><small>Published clips</small></span></div><div><Radio /><span><strong>Ended</strong><small>Session status</small></span></div></section><section className="summary-details card"><h2>Stream details</h2><dl><div><dt>Started</dt><dd>{session.startedAt ? new Date(session.startedAt).toLocaleString() : "Unavailable"}</dd></div><div><dt>Ended</dt><dd>{session.endedAt ? new Date(session.endedAt).toLocaleString() : "Unavailable"}</dd></div><div><dt>Peak viewers</dt><dd>Unavailable</dd></div><div><dt>Recording</dt><dd>Unavailable</dd></div><div><dt>Reactions</dt><dd>Unavailable</dd></div><div><dt>New followers</dt><dd>Unavailable</dd></div></dl></section><section className="summary-actions"><button type="button" className="btn btn-primary" onClick={() => void saveAsPost()} disabled={saving || !!savedPost}><Save />{savedPost ? "Saved as post" : saving ? "Saving…" : "Save as post"}</button><Link className="btn btn-secondary" href="/creator/clips"><Film /> Open clips</Link><Link className="btn btn-secondary" href="/creator/live"><Radio /> Go live again</Link><Link className="btn btn-ghost" href="/"><Home /> Return home</Link></section></main>;
}
