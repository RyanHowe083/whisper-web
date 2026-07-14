"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Film, Play, Plus, Radio, Shield } from "lucide-react";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, CreatorSearchResponse, LiveSessionResponse } from "@/lib/types/api";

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
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (sessionId) {
        const [sessions, ownProfile] = await Promise.all([apiClient.get<LiveSessionResponse[]>("/api/creator/live"), apiClient.get<CreatorProfileResponse>("/api/creator/profile")]);
        const source = sessions.find((item) => item.id === sessionId);
        if (!source) throw new Error("This live recording is unavailable");
        setSession(source); setProfile(ownProfile);
        const items = await apiClient.get<ClipResponse[]>(`/api/creators/${source.creatorId}/clips`);
        setClips(items.filter((item) => item.sourceLiveSessionId === sessionId));
      } else {
        const creators = await apiClient.get<CreatorSearchResponse[]>("/api/creators/search?q=");
        const groups = await Promise.all(creators.slice(0, 20).map((creator) => apiClient.get<ClipResponse[]>(`/api/creators/${creator.creatorId}/clips`).catch(() => [])));
        setClips(groups.flat().sort((left, right) => new Date(right.publishedAt ?? right.createdAt).getTime() - new Date(left.publishedAt ?? left.createdAt).getTime()));
      }
    } catch (reason) { setError(reason instanceof ApiError || reason instanceof Error ? reason.message : "Clips could not be loaded"); }
    finally { setLoading(false); }
  }, [sessionId]);

  useEffect(() => { void load(); }, [load]);

  const createClip = async (event: FormEvent) => {
    event.preventDefault();
    if (!session || !profile || !title.trim()) return;
    setCreating(true); setError("");
    try {
      const clip = await apiClient.post<ClipResponse>("/api/host/clips", { sourceCreatorId: profile.id, sourceLiveSessionId: session.id, title: title.trim(), caption: caption.trim() || null });
      setClips((items) => [clip, ...items]); setTitle(""); setCaption(""); setEditorOpen(false);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : "The clip could not be created"); }
    finally { setCreating(false); }
  };

  return <main className="page-wrap-wide afterglow-clips-page"><header className="page-header"><div><span className="eyebrow">Afterglow</span><h1>{session ? `Clips from ${session.title}` : "Clips"}</h1><p>{session ? "Create and revisit moments from this recording." : "Small moments worth replaying."}</p></div>{session && <button className="btn btn-primary" type="button" disabled={session.recordingStatus !== "READY"} onClick={() => setEditorOpen(true)}><Plus /> New clip</button>}</header>{session && <section className="panel clip-source-panel"><Radio /><div><strong>Recording status</strong><span>{session.recordingStatus ?? "Unavailable"}</span></div></section>}{error && <div className="studio-error" role="alert"><Shield />{error}<button type="button" onClick={() => void load()}>Retry</button></div>}{editorOpen && <form className="panel clip-editor-panel" onSubmit={createClip}><h2>Create clip</h2><label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label><label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} rows={3} /></label><div><button className="btn btn-secondary" type="button" onClick={() => setEditorOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={creating || !title.trim()}>{creating ? "Creating…" : "Create clip"}</button></div></form>}{loading ? <div className="feed-loading" role="status">Loading clips…</div> : !clips.length ? <section className="empty-state"><Film /><h2>No clips yet</h2><p>{session?.recordingStatus === "READY" ? "Create the first clip from this recording." : "Clips will be available when the recording is ready."}</p></section> : <section className="clip-grid">{clips.map((clip) => <article className="panel" key={clip.id}><Link href={`/clips/${clip.id}`}><div className="clip-visual">{clip.thumbnailUrl ? <img src={clip.thumbnailUrl} alt="" /> : <Play />}</div><h2>{clip.title}</h2><p>{clip.caption}</p><small>{clip.status}</small></Link></article>)}</section>}</main>;
}
