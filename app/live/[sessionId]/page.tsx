"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ExternalLink, Radio, RefreshCw } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import type { CreatorProfileResponse, LiveSessionResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import StreamViewer from "@/components/live/StreamViewer";
import LiveQuestionComposer from "@/components/live/LiveQuestionComposer";
import AppHeader from "@/components/AppHeader";

export default function FanLiveSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<LiveSessionResponse | null>(null);
  const [creator, setCreator] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const nextSession = await apiClient.get<LiveSessionResponse>(`/api/live/${sessionId}`);
      const nextCreator = await apiClient.get<CreatorProfileResponse>(`/api/creators/${nextSession.creatorId}`);
      setSession(nextSession);
      setCreator(nextCreator);
    } catch {
      setError("This live session could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <><AppHeader /><div className="page-wrap"><LoadingSpinner /></div></>;

  if (error || !session || !creator) {
    return <><AppHeader /><div className="page-wrap live-session-error">
      <Radio />
      <h1>Live session unavailable</h1>
      <p>{error || "This live session is unavailable."}</p>
      <button type="button" className="btn btn-secondary" onClick={() => void load()}><RefreshCw /> Retry</button>
    </div></>;
  }

  const isLive = session.status === "LIVE";
  const isEnded = ["ENDING", "PROCESSING", "READY", "FAILED", "PUBLISHED", "DELETED"].includes(session.status);

  return <><AppHeader /><main className="page-wrap live-viewer-page">
    <header className="live-session-heading">
      <div className="live-session-state">
        {isLive && <span className="live-badge"><i /> Live</span>}
        {isEnded && <span className="status-chip">Ended</span>}
        {session.status === "SCHEDULED" && <span className="status-chip upcoming">Upcoming</span>}
      </div>
      <h1>{session.title}</h1>
      {session.description && <p>{session.description}</p>}
      <a className="creator-live-link" href={`/c/${creator.id}`}>{creator.displayName}</a>
    </header>

    {session.externalStreamUrl && <section className="card live-external-stream"><div><ExternalLink /><strong>Watch the stream</strong></div><a href={session.externalStreamUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">Open external stream</a></section>}
    {isLive && !session.externalStreamUrl && <div className="live-stream-frame"><StreamViewer sessionId={sessionId} /></div>}
    {isLive && <LiveQuestionComposer session={session} creatorName={creator.displayName} />}

    {!isLive && <section className="card live-session-closed"><Radio /><h2>{isEnded ? "Session has ended" : "Session has not started yet"}</h2><p>{isEnded ? "Thanks for joining. Check the creator profile for a replay or future live sessions." : "Come back when the creator goes live to send a private question."}</p></section>}
  </main></>;
}
