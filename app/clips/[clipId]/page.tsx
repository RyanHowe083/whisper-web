"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check, Clipboard, Film, Shield } from "lucide-react";
import { ClipPreview } from "@/components/media/MediaRenderer";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";
import ReportDialog from "@/components/safety/ReportDialog";

export default function PublicClipPage() {
  const { clipId } = useParams<{ clipId: string }>();
  const [clip, setClip] = useState<ClipResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activityError, setActivityError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiClient.get<ClipResponse>(`/api/clips/${clipId}`);
      setClip(data);
      try {
        await apiClient.post(`/api/clips/${clipId}/view`, {});
        setActivityError("");
      } catch (caught) {
        setActivityError(caught instanceof ApiError ? caught.message : "View activity could not be recorded.");
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Clip not found or not publicly available.");
    } finally {
      setLoading(false);
    }
  }, [clipId]);

  useEffect(() => { void load(); }, [load]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActivityError("The clip link could not be copied. Copy it from the address bar instead.");
    }
  };

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  if (error || !clip) {
    return <div className="page-wrap clip-detail-error"><Film /><h1>Clip unavailable</h1><p>{error || "This clip may not be published."}</p><button className="btn btn-secondary" type="button" onClick={() => void load()}>Retry</button></div>;
  }

  return <main className="page-wrap clip-detail-page">
    <ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} playable className="clip-detail-media" />
    <section><h1>{clip.title}</h1>{clip.caption && <p>{clip.caption}</p>}<div className="clip-detail-meta"><Link href={`/c/${encodeURIComponent(clip.sourceCreatorId)}`}>View creator profile</Link>{clip.publishedAt && <TimeDisplay iso={clip.publishedAt} />}{clip.durationSeconds && <span>{clip.durationSeconds}s</span>}</div></section>
    {activityError && <div className="studio-error" role="alert">{activityError}</div>}
    <div className="clip-detail-actions"><button onClick={() => void handleCopy()} className="btn btn-secondary btn-sm">{copied ? <Check /> : <Clipboard />}{copied ? "Copied" : "Copy link"}</button><ReportDialog targetType="CLIP" targetId={clip.id} targetLabel="clip" triggerClassName="btn btn-secondary btn-sm" /></div>
    <aside className="clip-ownership-note"><Shield />Original creator retains ownership. This clip references the creator&apos;s protected recording.</aside>
  </main>;
}
