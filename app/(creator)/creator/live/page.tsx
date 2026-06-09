"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { LiveSessionResponse, LiveWhisperResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

const STATUS_LABELS: Record<string, string> = {
  WAITING: "Waiting", ANSWERED: "Answered", FEATURED: "Featured",
  SAVED: "Saved", CLIP_CANDIDATE: "Clip Candidate", DISMISSED: "Dismissed",
};
const STATUS_COLORS: Record<string, string> = {
  WAITING: "var(--info)", ANSWERED: "var(--success)", FEATURED: "var(--purple)",
  SAVED: "var(--warning)", CLIP_CANDIDATE: "#F59E0B", DISMISSED: "var(--faint)",
};

export default function CreatorLivePage() {
  const [sessions, setSessions] = useState<LiveSessionResponse[]>([]);
  const [selected, setSelected] = useState<LiveSessionResponse | null>(null);
  const [whispers, setWhispers] = useState<LiveWhisperResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [whisperLoading, setWhisperLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newStreamUrl, setNewStreamUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchSessions = useCallback(async () => {
    try {
      const data = await apiClient.get<LiveSessionResponse[]>("/api/creator/live");
      setSessions(data);
    } catch { setError("Failed to load sessions."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const fetchWhispers = useCallback(async (sessionId: string) => {
    setWhisperLoading(true);
    try {
      const data = await apiClient.get<LiveWhisperResponse[]>(`/api/creator/live/${sessionId}/whispers`);
      setWhispers(data);
    } catch { setWhispers([]); }
    finally { setWhisperLoading(false); }
  }, []);

  const startPolling = useCallback((id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => fetchWhispers(id), 5000);
  }, [fetchWhispers]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const handleSelect = (s: LiveSessionResponse) => {
    setSelected(s); fetchWhispers(s.id);
    if (s.status === "LIVE") startPolling(s.id); else stopPolling();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const s = await apiClient.post<LiveSessionResponse>("/api/creator/live", {
        title: newTitle.trim(), description: newDesc.trim() || undefined, externalStreamUrl: newStreamUrl.trim() || undefined,
      });
      setSessions((p) => [s, ...p]);
      setNewTitle(""); setNewDesc(""); setNewStreamUrl(""); setShowCreate(false);
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed."); }
    finally { setCreating(false); }
  };

  const handleStart = async (id: string) => {
    const s = await apiClient.patch<LiveSessionResponse>(`/api/creator/live/${id}/start`);
    setSessions((p) => p.map((x) => x.id === s.id ? s : x));
    setSelected(s); startPolling(id);
  };

  const handleEnd = async (id: string) => {
    const s = await apiClient.patch<LiveSessionResponse>(`/api/creator/live/${id}/end`);
    setSessions((p) => p.map((x) => x.id === s.id ? s : x));
    setSelected(s); stopPolling();
  };

  const handleWhisperStatus = async (sessionId: string, whisperId: string, status: string) => {
    const w = await apiClient.patch<LiveWhisperResponse>(`/api/creator/live/${sessionId}/whispers/${whisperId}/status`, { status });
    setWhispers((p) => p.map((x) => x.id === w.id ? w : x));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 20 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Live Sessions</h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>Host live Whisper sessions and manage your private message queue.</p>
      </div>
      {error && <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>{error}</div>}
      <div style={{ display: "grid", gridTemplateColumns: selected ? "280px 1fr" : "1fr", gap: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Sessions</h2>
            <button onClick={() => setShowCreate(!showCreate)} className="btn btn-primary btn-sm">{showCreate ? "Cancel" : "+ New"}</button>
          </div>
          {showCreate && (
            <form onSubmit={handleCreate} className="card-surface" style={{ padding: 16, marginBottom: 14, display: "flex", flexDirection: "column" as const, gap: 12 }}>
              <div><label className="field-label">Title</label><input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="field-input" placeholder="Sunday Q&A" required /></div>
              <div><label className="field-label">Description</label><textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="field-textarea" rows={2} /></div>
              <div><label className="field-label">External Stream URL</label><input type="url" value={newStreamUrl} onChange={(e) => setNewStreamUrl(e.target.value)} className="field-input" placeholder="https://twitch.tv/..." /></div>
              <button type="submit" disabled={creating || !newTitle.trim()} className="btn btn-primary btn-sm">{creating ? "Creating…" : "Create Session"}</button>
            </form>
          )}
          {sessions.length === 0 && !showCreate && (
            <div className="card" style={{ padding: "40px 20px", textAlign: "center" as const }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>🎙️</div>
              <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>No sessions yet.</p>
            </div>
          )}
          {sessions.map((s) => (
            <div key={s.id} onClick={() => handleSelect(s)} className="card-surface" style={{ padding: "12px 14px", marginBottom: 8, cursor: "pointer", borderLeft: selected?.id === s.id ? "3px solid var(--purple)" : "none", background: selected?.id === s.id ? "var(--soft-lavender)" : undefined }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: s.status === "LIVE" ? "var(--success)" : s.status === "ENDED" ? "var(--faint)" : "var(--warning)", padding: "2px 8px", background: s.status === "LIVE" ? "var(--success-soft)" : s.status === "ENDED" ? "var(--canvas)" : "var(--warning-soft)", borderRadius: "var(--radius-pill)" }}>
                  {s.status === "LIVE" ? "● LIVE" : s.status}
                </span>
                <span style={{ fontSize: 11, color: "var(--faint)" }}>{s.whisperCount} whispers</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{s.title}</div>
              <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2 }}><TimeDisplay iso={s.createdAt} /></div>
            </div>
          ))}
        </div>
        {selected && (
          <div className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>{selected.title}</div>
                {selected.externalStreamUrl && <a href={selected.externalStreamUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "var(--purple)", fontWeight: 500 }}>↗ External Stream</a>}
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                {selected.status === "SCHEDULED" && <button onClick={() => handleStart(selected.id)} className="btn btn-primary btn-sm">▶ Go Live</button>}
                {selected.status === "LIVE" && <button onClick={() => handleEnd(selected.id)} className="btn btn-danger btn-sm">■ End</button>}
                <button onClick={() => { setSelected(null); stopPolling(); }} className="btn btn-ghost btn-sm">✕</button>
              </div>
            </div>
            {selected.status === "LIVE" && <div style={{ padding: "8px 20px", background: "var(--success-soft)", borderBottom: "1px solid var(--success-border)", fontSize: 12, color: "var(--success)", fontWeight: 600 }}>● Live — refreshing every 5s</div>}
            {whisperLoading ? <div style={{ padding: 32, textAlign: "center" as const }}><LoadingSpinner /></div>
              : whispers.length === 0 ? <div style={{ padding: "40px 24px", textAlign: "center" as const, color: "var(--muted)", fontSize: 14 }}>{selected.status === "LIVE" ? "Waiting for live whispers…" : "No whispers yet."}</div>
              : whispers.map((w) => (
                <div key={w.id} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 15, color: "var(--ink)", margin: "0 0 6px", lineHeight: 1.5 }}>{w.message}</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" as const }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: STATUS_COLORS[w.status] ?? "var(--muted)", padding: "2px 8px", background: "var(--canvas)", borderRadius: "var(--radius-pill)", border: "1px solid var(--border)" }}>{STATUS_LABELS[w.status] ?? w.status}</span>
                      <span style={{ fontSize: 11, color: "var(--faint)" }}><TimeDisplay iso={w.createdAt} /></span>
                    </div>
                  </div>
                  {w.status === "WAITING" && (
                    <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "ANSWERED")} className="btn btn-secondary btn-sm" style={{ fontSize: 11, padding: "5px 9px" }}>✓</button>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "FEATURED")} className="btn btn-secondary btn-sm" style={{ fontSize: 11, padding: "5px 9px", color: "var(--purple)" }}>★</button>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "CLIP_CANDIDATE")} className="btn btn-secondary btn-sm" style={{ fontSize: 11, padding: "5px 9px" }}>🎬</button>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "DISMISSED")} className="btn btn-ghost btn-sm" style={{ fontSize: 11, padding: "5px 9px" }}>✕</button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}


