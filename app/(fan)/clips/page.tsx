"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorSearchResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";

interface DiscoveredClip extends ClipResponse {
  creatorName: string;
}

export default function FanClipsPage() {
  const [clips, setClips] = useState<DiscoveredClip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const creators = await apiClient.get<CreatorSearchResponse[]>("/api/creators/search?q=");
      const groups = await Promise.all(creators.slice(0, 20).map(async (creator) => {
        const items = await apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(creator.creatorId)}/clips`).catch(() => []);
        return items.map((clip) => ({ ...clip, creatorName: creator.displayName }));
      }));
      setClips(groups.flat().sort((a, b) => new Date(b.publishedAt ?? b.createdAt).getTime() - new Date(a.publishedAt ?? a.createdAt).getTime()));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Clips could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;
  const featured = clips[0];

  return (
    <div className="page-wrap-wide">
      <div style={{ marginBottom: 32 }}>
        <p className="label-micro" style={{ color: "var(--purple)", marginBottom: 7 }}>Cinematic moments</p>
        <h1 className="page-title" style={{ marginBottom: 8 }}>Clips</h1>
        <p style={{ color: "var(--muted)" }}>Short moments from creator streams, approved and fully attributed.</p>
      </div>
      {error && <ErrorBanner message={error} onRetry={load} />}
      {!error && !featured && <EmptyState message="No published clips yet" sub="Approved clips will appear here as creators publish them." />}
      {featured && <Link href={`/clips/${featured.id}`} className="surface" style={{ display: "grid", gridTemplateColumns: "minmax(240px,1.2fr) 1fr", overflow: "hidden", color: "var(--ink)", marginBottom: 24 }}>{featured.videoUrl ? <video src={featured.videoUrl} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", minHeight: 320, objectFit: "cover", background: "#000" }} aria-label={`Featured clip: ${featured.title}`} /> : <div style={{ minHeight: 320, background: "var(--studio-gradient)", display: "grid", placeItems: "center" }}><Icon name="play" width={48} height={48} /></div>}<div style={{ padding: 28, alignSelf: "end" }}><span className="chip chip-public">Featured</span><h2 style={{ fontSize: 28, margin: "14px 0 8px" }}>{featured.title}</h2><p style={{ color: "var(--muted)" }}>{featured.caption}</p><p style={{ color: "var(--purple)", marginTop: 18, fontWeight: 700 }}>{featured.creatorName}</p></div></Link>}
      {clips.length > 1 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>{clips.slice(1).map((clip) => <Link key={clip.id} href={`/clips/${clip.id}`} className="card card-lift" style={{ overflow: "hidden", color: "var(--ink)" }}>{clip.thumbnailUrl ? <img src={clip.thumbnailUrl} alt="" style={{ width: "100%", aspectRatio: "9/13", objectFit: "cover" }} /> : <div style={{ aspectRatio: "9/13", background: "var(--studio-gradient)", display: "grid", placeItems: "center" }}><Icon name="play" width={36} height={36} /></div>}<div style={{ padding: 15 }}><strong>{clip.title}</strong><div style={{ color: "var(--muted)", fontSize: 13, marginTop: 5 }}>{clip.creatorName}</div></div></Link>)}</div>}
    </div>
  );
}

