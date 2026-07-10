"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import type { LiveSessionResponse, LiveWhisperResponse, PostResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";
import StreamBroadcaster from "@/components/live/StreamBroadcaster";
import { getDevIdentity } from "@/lib/identity/dev-identity";

const STATUS_LABELS: Record<string, string> = {
  WAITING: "Waiting", ANSWERED: "Answered", FEATURED: "Featured",
  SAVED: "Saved", CLIP_CANDIDATE: "Clip Candidate", DISMISSED: "Dismissed",
};
const STATUS_COLORS: Record<string, string> = {
  WAITING: "var(--info)", ANSWERED: "var(--success)", FEATURED: "var(--purple)",
  SAVED: "var(--warning)", CLIP_CANDIDATE: "#F59E0B", DISMISSED: "var(--faint)",
};

export default function CreatorLivePage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<LiveSessionResponse[]>([]);
  const [selected, setSelected] = useState<LiveSessionResponse | null>(null);
  const [whispers, setWhispers] = useState<LiveWhisperResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [whisperLoading, setWhisperLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [savingAsPost, setSavingAsPost] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const myCreatorId = typeof window !== "undefined" ? getDevIdentity().creatorId ?? "" : "";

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
    setSelected(s);
    fetchWhispers(s.id);
    if (s.status === "LIVE") startPolling(s.id); else stopPolling();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const s = await apiClient.post<LiveSessionResponse>("/api/creator/live", {
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
      });
      setSessions((p) => [s, ...p]);
      setNewTitle("");
      setNewDesc("");
      setShowCreate(false);
      setSelected(s);
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed."); }
    finally { setCreating(false); }
  };

  const handleGoLive = async (id: string) => {
    try {
      const s = await apiClient.patch<LiveSessionResponse>(`/api/creator/live/${id}/start`);
      setSessions((p) => p.map((x) => x.id === s.id ? s : x));
      setSelected(s);
      startPolling(id);
    } catch { setError("Failed to start session."); }
  };

  const handleEnd = async (id: string) => {
    try {
      const s = await apiClient.patch<LiveSessionResponse>(`/api/creator/live/${id}/end`);
      setSessions((p) => p.map((x) => x.id === s.id ? s : x));
      setSelected(s);
      stopPolling();
    } catch { setError("Failed to end session."); }
  };

  const handleWhisperStatus = async (sessionId: string, whisperId: string, status: string) => {
    const w = await apiClient.patch<LiveWhisperResponse>(`/api/creator/live/${sessionId}/whispers/${whisperId}/status`, { status });
    setWhispers((p) => p.map((x) => x.id === w.id ? w : x));
  };

  const handleSaveAsPost = async (sessionId: string) => {
    setSavingAsPost(true);
    try {
      await apiClient.post<PostResponse>(`/api/creator/live/${sessionId}/save-as-post`);
      router.push("/creator/posts");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save as post.");
    } finally {
      setSavingAsPost(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const isLive = selected?.status === "LIVE";

  return (
    <div className="studio-page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20, gap: 12, flexWrap: "wrap" as const }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Live Studio</h1>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>Stream live from your browser. Fans can send private Whispers in real time.</p>
        </div>
        <button onClick={() => setShowCreate(!showCreate)} className="btn btn-primary btn-sm">
          {showCreate ? "Cancel" : "🎙️ New Session"}
        </button>
      </div>

      {error && <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>{error}</div>}

      {showCreate && (
        <form onSubmit={handleCreate} className="card-surface" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", margin: "0 0 16px" }}>Create Live Session</h3>
          <div style={{ display: "flex", flexDirection: "column" as const, gap: 12 }}>
            <div>
              <label className="field-label">Session Title</label>
              <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="field-input" placeholder="Sunday Q&A, Behind the scenes…" required />
            </div>
            <div>
              <label className="field-label">Description (optional)</label>
              <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="field-textarea" rows={2} placeholder="What's this session about?" />
            </div>
            <button type="submit" disabled={creating || !newTitle.trim()} className="btn btn-primary">
              {creating ? "Creating…" : "Create Session"}
            </button>
          </div>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: selected ? "260px 1fr" : "1fr", gap: 20 }}>
        <div>
          {sessions.length === 0 && !showCreate && (
            <div className="card" style={{ padding: "40px 20px", textAlign: "center" as const }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🎙️</div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: "0 0 8px" }}>No sessions yet</h3>
              <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 16px" }}>Create a live session to start streaming from your browser camera.</p>
              <button onClick={() => setShowCreate(true)} className="btn btn-primary btn-sm">🎙️ New Session</button>
            </div>
          )}
          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => handleSelect(s)}
              className="card-surface"
              style={{ padding: "12px 14px", marginBottom: 8, cursor: "pointer", borderLeft: selected?.id === s.id ? "3px solid var(--purple)" : "3px solid transparent", background: selected?.id === s.id ? "var(--soft-lavender)" : undefined }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{
                  fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: "var(--radius-pill)",
                  color: s.status === "LIVE" ? "var(--success)" : s.status === "ENDED" ? "var(--faint)" : "var(--warning)",
                  background: s.status === "LIVE" ? "var(--success-soft)" : s.status === "ENDED" ? "var(--canvas)" : "var(--warning-soft)",
                }}>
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
          <div>
            <div className="card-surface" style={{ overflow: "hidden", marginBottom: 16 }}>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>{selected.title}</div>
                  {selected.description && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{selected.description}</div>}
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  {selected.status === "SCHEDULED" && (
                    <button onClick={() => handleGoLive(selected.id)} className="btn btn-primary btn-sm">
                      ● Go Live
                    </button>
                  )}
                  {selected.status === "LIVE" && (
                    <button onClick={() => handleEnd(selected.id)} className="btn btn-danger btn-sm">
                      ■ End Stream
                    </button>
                  )}
                  <button onClick={() => { setSelected(null); stopPolling(); }} className="btn btn-ghost btn-sm">✕</button>
                </div>
              </div>

              {isLive ? (
                <div style={{ padding: "20px" }}>
                  <div style={{ marginBottom: 16, padding: "10px 14px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--success)", display: "inline-block", flexShrink: 0 }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--success)" }}>Session is LIVE</span>
                    <span style={{ fontSize: 12, color: "var(--slate)" }}>— click Start Camera to begin broadcasting</span>
                  </div>
                  {myCreatorId && (
                    <StreamBroadcaster sessionId={selected.id} creatorId={myCreatorId} />
                  )}
                </div>
              ) : selected.status === "SCHEDULED" ? (
                <div style={{ padding: "32px 24px", textAlign: "center" as const }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>📹</div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: "0 0 8px" }}>Ready to go live?</h3>
                  <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 20px" }}>
                    Click <strong>Go Live</strong> to start the session. Your browser will request camera and microphone access.
                  </p>
                  <button onClick={() => handleGoLive(selected.id)} className="btn btn-primary">
                    ● Go Live Now
                  </button>
                </div>
              ) : (
                <div style={{ padding: "32px 24px", textAlign: "center" as const }}>
                  <div style={{ fontSize: 36, marginBottom: 12 }}>✅</div>
                  <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 20px" }}>This session has ended.</p>
                  <button
                    onClick={() => handleSaveAsPost(selected.id)}
                    disabled={savingAsPost}
                    className="btn btn-primary btn-sm"
                  >
                    {savingAsPost ? "Saving…" : "📝 Save as Post"}
                  </button>
                </div>
              )}
            </div>

            <div className="card-surface" style={{ overflow: "hidden" }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Live Whispers</h3>
                {isLive && <span style={{ fontSize: 11, color: "var(--muted)" }}>Refreshing every 5s</span>}
              </div>
              {whisperLoading ? (
                <div style={{ padding: 32, textAlign: "center" as const }}><LoadingSpinner /></div>
              ) : whispers.length === 0 ? (
                <div style={{ padding: "32px 24px", textAlign: "center" as const, color: "var(--muted)", fontSize: 13 }}>
                  {isLive ? "Waiting for fans to send live whispers…" : "No whispers in this session."}
                </div>
              ) : whispers.map((w) => (
                <div key={w.id} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 15, color: "var(--ink)", margin: "0 0 6px", lineHeight: 1.5 }}>{w.message}</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" as const }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: STATUS_COLORS[w.status] ?? "var(--muted)", padding: "2px 8px", background: "var(--canvas)", borderRadius: "var(--radius-pill)", border: "1px solid var(--border)" }}>
                        {STATUS_LABELS[w.status] ?? w.status}
                      </span>
                      <span style={{ fontSize: 11, color: "var(--faint)" }}><TimeDisplay iso={w.createdAt} /></span>
                    </div>
                  </div>
                  {w.status === "WAITING" && (
                    <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "ANSWERED")} className="btn btn-secondary btn-sm" style={{ fontSize: 11 }}>✓</button>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "FEATURED")} className="btn btn-secondary btn-sm" style={{ fontSize: 11, color: "var(--purple)" }}>★</button>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "CLIP_CANDIDATE")} className="btn btn-secondary btn-sm" style={{ fontSize: 11 }}>🎬</button>
                      <button onClick={() => handleWhisperStatus(selected.id, w.id, "DISMISSED")} className="btn btn-ghost btn-sm" style={{ fontSize: 11 }}>✕</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

