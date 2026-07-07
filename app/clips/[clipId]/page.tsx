"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import type { ClipResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

export default function PublicClipPage() {
  const { clipId } = useParams<{ clipId: string }>();
  const [clip, setClip] = useState<ClipResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiClient.get<ClipResponse>(`/api/clips/${clipId}`)
      .then((data) => {
        setClip(data);
        apiClient.post(`/api/clips/${clipId}/view`, {}).catch(() => {});
      })
      .catch(() => setError("Clip not found or not publicly available."))
      .finally(() => setLoading(false));
  }, [clipId]);

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  if (error || !clip) {
    return (
      <div className="page-wrap" style={{ textAlign: "center" as const, paddingTop: 80 }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>🎬</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--ink)", marginBottom: 8 }}>Clip not found</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>This clip may not be available yet.</p>
      </div>
    );
  }

  return (
    <div className="page-wrap" style={{ maxWidth: 720 }}>
      {clip.thumbnailUrl ? (
        <div style={{ width: "100%", aspectRatio: "16/9", borderRadius: "var(--radius-lg)", overflow: "hidden", background: "var(--canvas)", marginBottom: 24, boxShadow: "var(--shadow-card)" }}>
          <img src={clip.thumbnailUrl} alt={clip.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      ) : (
        <div style={{ width: "100%", aspectRatio: "16/9", borderRadius: "var(--radius-lg)", background: "var(--hero-gradient)", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--shadow-card)" }}>
          <span style={{ fontSize: 64 }}>🎬</span>
        </div>
      )}

      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: "clamp(22px,4vw,32px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>{clip.title}</h1>
        {clip.caption && <p style={{ fontSize: 15, color: "var(--slate)", lineHeight: 1.6, marginBottom: 12 }}>{clip.caption}</p>}
        <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 13, color: "var(--muted)", flexWrap: "wrap" as const }}>
          <Link href={`/c/${encodeURIComponent(clip.sourceCreatorId)}`} style={{ fontWeight: 600, color: "var(--purple)" }}>
            View Creator Profile
          </Link>
          {clip.publishedAt && <TimeDisplay iso={clip.publishedAt} />}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={handleCopy} className="btn btn-secondary btn-sm">
          {copied ? "✓ Copied!" : "📋 Copy Link"}
        </button>
        {clip.videoUrl && (
          <a href={clip.videoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
            ▶ Watch Video ↗
          </a>
        )}
      </div>

      <div style={{ marginTop: 28, padding: "14px 18px", background: "var(--private-gradient)", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 12, color: "var(--slate)" }}>
        🎭 Original creator retains full ownership. Clip created by an approved clipper.
      </div>
    </div>
  );
}

