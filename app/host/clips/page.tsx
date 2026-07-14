"use client";

import { Clapperboard, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { ClipPreview } from "@/components/media/MediaRenderer";
import TimeDisplay from "@/components/TimeDisplay";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, ClipperAssignmentResponse } from "@/lib/types/api";

const statusColor: Record<string, string> = { DRAFT: "var(--faint)", PENDING_APPROVAL: "var(--warning)", PUBLISHED: "var(--success)", REJECTED: "var(--danger)", REMOVED: "var(--danger)" };

export default function HostClipsPage() {
  const [clips, setClips] = useState<ClipResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [creatorId, setCreatorId] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [assignments, setAssignments] = useState<ClipperAssignmentResponse[]>([]);
  const load = useCallback(async () => { try { setClips(await apiClient.get<ClipResponse[]>("/api/host/clips")); } catch (caught) { setError(caught instanceof ApiError ? caught.message : "Clips could not be loaded."); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { apiClient.get<ClipperAssignmentResponse[]>("/api/host/clips/assignments").then((items) => { const active = items.filter((item) => item.active); setAssignments(active); setCreatorId(active[0]?.creatorId ?? ""); }).catch(() => setAssignments([])); }, []);
  const create = async (event: React.FormEvent) => { event.preventDefault(); setCreating(true); setError(""); try { const clip = await apiClient.post<ClipResponse>("/api/host/clips", { sourceCreatorId: creatorId, title: title.trim(), caption: caption.trim() || undefined, videoUrl: videoUrl.trim() || undefined }); setClips((current) => [clip, ...current]); setTitle(""); setCaption(""); setVideoUrl(""); setShowCreate(false); } catch (caught) { setError(caught instanceof ApiError ? caught.message : "Clip could not be created."); } finally { setCreating(false); } };
  if (loading) return <main className="host-page"><LoadingSpinner /></main>;
  return <main className="host-page"><header className="host-page-title"><div><span>Library</span><h2>My Clips</h2><p>Clips you have created for approved creators.</p></div><button type="button" className="btn btn-primary" onClick={() => setShowCreate((value) => !value)}>{showCreate ? "Cancel" : <><Plus />New clip draft</>}</button></header>{error && <div className="studio-error" role="alert">{error}</div>}{showCreate && <form className="panel host-clip-form" onSubmit={create}><label>Source creator<select value={creatorId} onChange={(event) => setCreatorId(event.target.value)} required><option value="">Select an approved creator</option>{assignments.map((item) => <option key={item.creatorId} value={item.creatorId}>{item.creatorDisplayName ?? item.creatorId}</option>)}</select></label><label>Clip title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label><label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} rows={3} /></label><details className="settings-advanced"><summary>Advanced media source</summary><label>Video URL<input type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} placeholder="https://" /></label></details><button className="btn btn-primary" type="submit" disabled={creating || !creatorId || !title.trim()}>{creating ? "Submitting…" : "Submit for approval"}</button></form>}{clips.length === 0 ? <section className="empty-state panel"><Clapperboard /><h2>No clips yet</h2><p>Create a draft from a recording or approved media source.</p></section> : <div className="host-clip-list">{clips.map((clip) => <article className="host-clip-card panel" key={clip.id}><ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /><div><span style={{ color: statusColor[clip.status] ?? "var(--faint)" }}>{clip.status.replaceAll("_", " ")}</span><h3>{clip.title}</h3>{clip.caption && <p>{clip.caption}</p>}<TimeDisplay iso={clip.createdAt} /></div></article>)}</div>}</main>;
}
