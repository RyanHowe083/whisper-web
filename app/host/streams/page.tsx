"use client";

import { Clapperboard, ExternalLink, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { VideoMedia } from "@/components/media/MediaRenderer";
import LoadingSpinner from "@/components/LoadingSpinner";
import { apiClient, ApiError } from "@/lib/api/client";
import type { LiveSessionResponse } from "@/lib/types/api";

export default function HostStreamsPage() {
  const [sessions, setSessions] = useState<LiveSessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { apiClient.get<LiveSessionResponse[]>("/api/creator/live").then(setSessions).catch((caught) => setError(caught instanceof ApiError ? caught.message : "Stream history is unavailable." )).finally(() => setLoading(false)); }, []);
  if (loading) return <main className="host-page"><LoadingSpinner /></main>;
  return <main className="host-page"><header className="host-page-title"><span>Library</span><h2>Stream history</h2><p>Revisit playable recordings and turn the best moments into posts or clips.</p></header>{error && <div className="studio-error" role="alert">{error}</div>}{!error && sessions.length === 0 && <section className="empty-state panel"><Radio /><h2>No stream history yet</h2><p>Completed live sessions and saved replays will appear here.</p><Link className="btn btn-primary" href="/creator/live">Go Live</Link></section>}<div className="stream-history-grid">{sessions.map((session) => <article className="panel" key={session.id}>{session.playbackUrl ? <VideoMedia src={session.playbackUrl} alt={`${session.title} replay`} fallbackLabel="Replay unavailable" /> : <div className="stream-processing"><Radio /><strong>{session.recordingStatus ?? session.status}</strong><span>{session.processingProgress > 0 && session.processingProgress < 100 ? `${session.processingProgress}% processed` : "Replay not available"}</span></div>}<div className="stream-history-copy"><span>{session.status}</span><h3>{session.title}</h3>{session.description && <p>{session.description}</p>}<div>{session.playbackUrl && <Link className="btn btn-primary btn-sm" href={`/clips?session=${session.id}`}><Clapperboard />Create clip</Link>}{session.savedPostId && <Link className="btn btn-secondary btn-sm" href={`/c/${session.creatorId}/p/${session.savedPostId}`}>Saved post <ExternalLink /></Link>}<Link className="btn btn-ghost btn-sm" href={`/live/${session.id}/summary`}>View summary</Link></div></div></article>)}</div></main>;
}
