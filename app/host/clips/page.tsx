"use client";

import { Clapperboard, Film } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { ClipPreview } from "@/components/media/MediaRenderer";
import TimeDisplay from "@/components/TimeDisplay";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse } from "@/lib/types/api";

const statusColor: Record<string, string> = { DRAFT: "var(--faint)", PENDING_APPROVAL: "var(--warning)", PUBLISHED: "var(--success)", REJECTED: "var(--danger)", REMOVED: "var(--danger)" };

export default function HostClipsPage() {
  const [clips, setClips] = useState<ClipResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { try { setClips(await apiClient.get<ClipResponse[]>("/api/host/clips")); } catch (caught) { setError(caught instanceof ApiError ? caught.message : "Clips could not be loaded."); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  if (loading) return <main className="host-page"><LoadingSpinner /></main>;
  return <main className="host-page"><header className="host-page-title"><div><span>Library</span><h2>My Clips</h2><p>Playable moments created from your saved live recordings.</p></div><Link className="btn btn-primary" href="/host/streams"><Film />Choose a recording</Link></header>{error && <div className="studio-error" role="alert">{error}</div>}{clips.length === 0 ? <section className="empty-state panel"><Clapperboard /><h2>No clips yet</h2><p>Choose a ready recording, set a start and end time, and publish your first clip.</p><Link className="btn btn-primary" href="/host/streams">Browse recordings</Link></section> : <div className="host-clip-list">{clips.map((clip) => <Link href={`/clips/${clip.id}`} className="host-clip-card panel" key={clip.id}><ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /><div><span style={{ color: statusColor[clip.status] ?? "var(--faint)" }}>{clip.status.replaceAll("_", " ")}</span><h3>{clip.title}</h3>{clip.caption && <p>{clip.caption}</p>}<TimeDisplay iso={clip.createdAt} /></div></Link>)}</div>}</main>;
}
