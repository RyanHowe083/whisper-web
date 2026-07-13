"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, ClipperAssignmentResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "var(--faint)", PENDING_APPROVAL: "var(--warning)", PUBLISHED: "var(--success)",
  REJECTED: "var(--danger)", REMOVED: "var(--danger)",
};

export default function HostClipsPage() {
  const [clips, setClips] = useState<ClipResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCaption, setNewCaption] = useState("");
  const [newCreatorId, setNewCreatorId] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [assignments, setAssignments] = useState<ClipperAssignmentResponse[]>([]);

  const fetchClips = useCallback(async () => {
    try {
      const data = await apiClient.get<ClipResponse[]>("/api/host/clips");
      setClips(data);
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed to load clips."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchClips(); }, [fetchClips]);
  useEffect(() => {
    apiClient.get<ClipperAssignmentResponse[]>("/api/host/clips/assignments").then((data) => {
      setAssignments(data.filter((item) => item.active));
      setNewCreatorId((current) => current || data.find((item) => item.active)?.creatorId || "");
    }).catch(() => setAssignments([]));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const c = await apiClient.post<ClipResponse>("/api/host/clips", {
        sourceCreatorId: newCreatorId,
        title: newTitle.trim(),
        caption: newCaption.trim() || undefined,
        videoUrl: newVideoUrl.trim() || undefined,
      });
      setClips((p) => [c, ...p]);
      setNewTitle(""); setNewCaption(""); setNewVideoUrl("");
      setShowCreate(false);
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed."); }
    finally { setCreating(false); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 20 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>My Clips</h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>Clips you&apos;ve created for approved creators.</p>
      </div>
      {error && <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
        <button onClick={() => setShowCreate(!showCreate)} className="btn btn-primary btn-sm">{showCreate ? "Cancel" : "+ New Clip Draft"}</button>
      </div>
      {showCreate && (
        <form onSubmit={handleCreate} className="card-surface" style={{ padding: 16, marginBottom: 20, display: "flex", flexDirection: "column" as const, gap: 12 }}>
          <div><label className="field-label" htmlFor="clip-source">Source creator</label><select id="clip-source" value={newCreatorId} onChange={(e) => setNewCreatorId(e.target.value)} className="field-input" required><option value="">Select an approved creator</option>{assignments.map((item) => <option key={item.creatorId} value={item.creatorId}>{item.creatorDisplayName ?? item.creatorId}</option>)}</select></div>
          <div><label className="field-label">Clip Title</label><input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="field-input" required /></div>
          <div><label className="field-label">Caption</label><textarea value={newCaption} onChange={(e) => setNewCaption(e.target.value)} className="field-textarea" rows={2} /></div>
          <div><label className="field-label">Video URL (optional)</label><input type="url" value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} className="field-input" /></div>
          <button type="submit" disabled={creating || !newTitle.trim() || !newCreatorId} className="btn btn-primary btn-sm">{creating ? "Submitting…" : "Submit for Approval"}</button>
        </form>
      )}
      {clips.length === 0 ? (
        <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>🎬</div>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>No clips yet. Create your first draft.</p>
        </div>
      ) : (
        <div className="card-surface" style={{ overflow: "hidden" }}>
          {clips.map((clip) => (
            <div key={clip.id} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 14, alignItems: "flex-start" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", marginBottom: 4 }}>{clip.title}</div>
                {clip.caption && <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 6px", lineHeight: 1.4 }}>{clip.caption}</p>}
                <div style={{ display: "flex", gap: 10, fontSize: 12, color: "var(--faint)", flexWrap: "wrap" as const }}>
                  <span style={{ color: STATUS_COLOR[clip.status] ?? "var(--faint)", fontWeight: 700 }}>{clip.status}</span>
                  <TimeDisplay iso={clip.createdAt} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


