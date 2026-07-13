"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "var(--faint)", PENDING_APPROVAL: "var(--warning)", PUBLISHED: "var(--success)",
  REJECTED: "var(--danger)", REMOVED: "var(--danger)",
};

export default function CreatorClipsPage() {
  const [pending, setPending] = useState<ClipResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<ClipResponse[]>("/api/creator/clips/pending");
      setPending(data);
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed to load clips."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPending(); }, [fetchPending]);

  const handleApprove = async (clipId: string) => {
    const updated = await apiClient.patch<ClipResponse>(`/api/creator/clips/${clipId}/approve`);
    setPending((p) => p.filter((c) => c.id !== updated.id));
  };

  const handleReject = async (clipId: string) => {
    const updated = await apiClient.patch<ClipResponse>(`/api/creator/clips/${clipId}/reject`);
    setPending((p) => p.filter((c) => c.id !== updated.id));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 20 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Clips</h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>Review and approve clip drafts from your approved clippers.</p>
      </div>
      {error && <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>{error}</div>}
      {pending.length === 0 ? (
        <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>🎬</div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>No pending clips</h3>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
            When approved clippers submit draft clips for your content, they&apos;ll appear here for review.
          </p>
        </div>
      ) : (
        <div className="card-surface" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{pending.length} clip{pending.length !== 1 ? "s" : ""} pending review</div>
          </div>
          {pending.map((clip) => (
            <div key={clip.id} style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 16, alignItems: "flex-start" }}>
              {clip.thumbnailUrl && (
                <div style={{ width: 80, height: 50, borderRadius: "var(--radius-sm)", overflow: "hidden", flexShrink: 0, background: "var(--canvas)" }}>
                  <img src={clip.thumbnailUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", marginBottom: 4 }}>{clip.title}</div>
                {clip.caption && <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 6px", lineHeight: 1.4 }}>{clip.caption}</p>}
                <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12, color: "var(--faint)", flexWrap: "wrap" as const }}>
                  <span style={{ color: STATUS_COLOR[clip.status] ?? "var(--faint)", fontWeight: 700 }}>{clip.status}</span>
                  <span>Clipper: {clip.createdByClipperId.slice(0, 8)}…</span>
                  <TimeDisplay iso={clip.createdAt} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                <button onClick={() => handleApprove(clip.id)} className="btn btn-primary btn-sm">✓ Approve</button>
                <button onClick={() => handleReject(clip.id)} className="btn btn-danger btn-sm">✕ Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


