"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CircleResponse, CircleMemberResponse, CircleResponseItem, FanSummaryResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import AvatarDisplay from "@/components/AvatarDisplay";
import TimeDisplay from "@/components/TimeDisplay";

type Tab = "members" | "responses";

export default function CreatorCirclesPage() {
  const [circles, setCircles] = useState<CircleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedCircle, setSelectedCircle] = useState<CircleResponse | null>(null);
  const [tab, setTab] = useState<Tab>("members");
  const [members, setMembers] = useState<CircleMemberResponse[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [responses, setResponses] = useState<CircleResponseItem[]>([]);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [fanSearch, setFanSearch] = useState("");
  const [fanResults, setFanResults] = useState<FanSummaryResponse[]>([]);
  const [fanSearching, setFanSearching] = useState(false);
  const [addingFan, setAddingFan] = useState<string | null>(null);

  const fetchCircles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<CircleResponse[]>("/api/creator/circles");
      setCircles(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load circles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCircles(); }, [fetchCircles]);

  const fetchMembers = useCallback(async (circleId: string) => {
    setMembersLoading(true);
    try {
      const data = await apiClient.get<CircleMemberResponse[]>(`/api/creator/circles/${circleId}/members`);
      setMembers(data);
    } catch {
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  }, []);

  const fetchResponses = useCallback(async (circleId: string) => {
    setResponsesLoading(true);
    try {
      const data = await apiClient.get<CircleResponseItem[]>(`/api/creator/circles/${circleId}/responses`);
      setResponses(data);
    } catch {
      setResponses([]);
    } finally {
      setResponsesLoading(false);
    }
  }, []);

  const handleSelectCircle = (circle: CircleResponse) => {
    setSelectedCircle(circle);
    setTab("members");
    setFanSearch("");
    setFanResults([]);
    fetchMembers(circle.id);
  };

  const handleTabChange = (t: Tab) => {
    setTab(t);
    if (!selectedCircle) return;
    if (t === "members") fetchMembers(selectedCircle.id);
    else fetchResponses(selectedCircle.id);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await apiClient.post<CircleResponse>("/api/creator/circles", { name: newName.trim(), description: newDesc.trim() });
      setCircles((prev) => [created, ...prev]);
      setNewName(""); setNewDesc(""); setShowCreate(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create circle.");
    } finally {
      setCreating(false);
    }
  };

  const handleFanSearch = async (q: string) => {
    setFanSearch(q);
    if (q.trim().length < 2) { setFanResults([]); return; }
    setFanSearching(true);
    try {
      const data = await apiClient.get<FanSummaryResponse[]>(`/api/creator/fans/search?q=${encodeURIComponent(q.trim())}`);
      setFanResults(data.filter(f => f.displayName));
    } catch {
      setFanResults([]);
    } finally {
      setFanSearching(false);
    }
  };

  const handleAddFan = async (fan: FanSummaryResponse) => {
    if (!selectedCircle || !fan.userId) return;
    setAddingFan(fan.userId);
    try {
      await apiClient.post<CircleMemberResponse>(`/api/creator/circles/${selectedCircle.id}/members`, { userId: fan.userId });
      setFanSearch(""); setFanResults([]);
      fetchMembers(selectedCircle.id);
      setCircles((prev) => prev.map((c) => c.id === selectedCircle.id ? { ...c, memberCount: c.memberCount + 1 } : c));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add member.");
    } finally {
      setAddingFan(null);
    }
  };

  const handleRemoveMember = async (membershipId: string) => {
    if (!selectedCircle) return;
    try {
      await apiClient.delete(`/api/creator/circles/${selectedCircle.id}/members/${membershipId}`);
      setMembers((prev) => prev.filter((m) => m.membershipId !== membershipId));
      setCircles((prev) => prev.map((c) => c.id === selectedCircle.id ? { ...c, memberCount: Math.max(0, c.memberCount - 1) } : c));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove member.");
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 8 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Circles</h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>Exclusive groups where selected members can see each other's responses.</p>
      </div>

      <div style={{ padding: "10px 16px", background: "var(--soft-lavender)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius)", marginBottom: 24, fontSize: 13, color: "var(--purple)", fontWeight: 500 }}>
        ⭕ Private Whispers remain default. Circle responses are explicit and separate.
      </div>

      {error && (
        <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>
          {error}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: selectedCircle ? "300px 1fr" : "1fr", gap: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Your Circles</h2>
            <button onClick={() => setShowCreate(!showCreate)} className="btn btn-primary btn-sm">
              {showCreate ? "Cancel" : "+ New Circle"}
            </button>
          </div>

          {showCreate && (
            <form onSubmit={handleCreate} className="card-surface" style={{ padding: "16px 18px", marginBottom: 14, display: "flex", flexDirection: "column" as const, gap: 12 }}>
              <div>
                <label className="field-label">Circle Name</label>
                <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Inner Circle" className="field-input" maxLength={100} required />
              </div>
              <div>
                <label className="field-label">Description</label>
                <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What is this circle for?" className="field-textarea" rows={2} maxLength={500} />
              </div>
              <button type="submit" disabled={creating || !newName.trim()} className="btn btn-primary btn-sm">
                {creating ? "Creating…" : "Create Circle"}
              </button>
            </form>
          )}

          {circles.length === 0 && !showCreate && (
            <div className="card" style={{ padding: "40px 20px", textAlign: "center" as const }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⭕</div>
              <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>No circles yet. Create your first one.</p>
            </div>
          )}

          {circles.map((circle) => (
            <div
              key={circle.id}
              onClick={() => handleSelectCircle(circle)}
              className="card-surface"
              style={{
                padding: "14px 16px", marginBottom: 8, cursor: "pointer",
                borderLeft: selectedCircle?.id === circle.id ? "3px solid var(--purple)" : "none",
                background: selectedCircle?.id === circle.id ? "var(--soft-lavender)" : undefined,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", marginBottom: 3 }}>{circle.name}</div>
              {circle.description && <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 6px", lineHeight: 1.4 }}>{circle.description}</p>}
              <div style={{ fontSize: 11, color: "var(--faint)" }}>
                {circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""} · <TimeDisplay iso={circle.createdAt} />
              </div>
            </div>
          ))}
        </div>

        {selectedCircle && (
          <div className="card-surface" style={{ overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{selectedCircle.name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{selectedCircle.memberCount} members</div>
              </div>
              <button onClick={() => setSelectedCircle(null)} className="btn btn-ghost btn-sm">✕ Close</button>
            </div>

            <div style={{ display: "flex", borderBottom: "1px solid var(--border)" }}>
              {(["members", "responses"] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => handleTabChange(t)}
                  style={{
                    flex: 1, padding: "10px 16px", fontSize: 13, fontWeight: tab === t ? 700 : 500,
                    color: tab === t ? "var(--purple)" : "var(--muted)",
                    background: tab === t ? "var(--soft-lavender)" : "transparent",
                    border: "none", borderBottom: tab === t ? "2px solid var(--purple)" : "2px solid transparent",
                    cursor: "pointer", textTransform: "capitalize" as const,
                  }}
                >
                  {t === "members" ? `Members (${selectedCircle.memberCount})` : "Responses"}
                </button>
              ))}
            </div>

            {tab === "members" && (
              <div>
                <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)" }}>
                  <label className="field-label" style={{ marginBottom: 6, display: "block" }}>Add by fan display name</label>
                  <input
                    type="text"
                    value={fanSearch}
                    onChange={(e) => handleFanSearch(e.target.value)}
                    placeholder="Search fans…"
                    className="field-input"
                    style={{ marginBottom: fanResults.length > 0 ? 8 : 0 }}
                  />
                  {fanSearching && <div style={{ fontSize: 12, color: "var(--muted)", padding: "4px 0" }}>Searching…</div>}
                  {fanResults.map((f) => (
                    <div key={f.userId} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                      <AvatarDisplay name={f.displayName ?? "?"} avatarUrl={f.avatarUrl} size={32} borderRadius="var(--radius-sm)" />
                      <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>{f.displayName}</div>
                      <button
                        onClick={() => handleAddFan(f)}
                        disabled={addingFan === f.userId}
                        className="btn btn-primary btn-sm"
                        style={{ fontSize: 11 }}
                      >
                        {addingFan === f.userId ? "Adding…" : "Add"}
                      </button>
                    </div>
                  ))}
                </div>

                {membersLoading ? (
                  <div style={{ padding: 32, textAlign: "center" as const }}><LoadingSpinner /></div>
                ) : members.length === 0 ? (
                  <div style={{ padding: "40px 24px", textAlign: "center" as const, color: "var(--muted)", fontSize: 14 }}>
                    No members yet. Search for fans above to add them.
                  </div>
                ) : (
                  <div>
                    {members.map((m) => (
                      <div key={m.membershipId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: "1px solid var(--border)", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <AvatarDisplay name={m.displayName ?? String(m.userId)} avatarUrl={m.avatarUrl} size={32} borderRadius="var(--radius-sm)" />
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>
                              {m.displayName ?? <span style={{ fontFamily: "monospace", fontSize: 11 }}>{String(m.userId).slice(0, 8)}…</span>}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>{m.role} · Joined <TimeDisplay iso={m.joinedAt} /></div>
                          </div>
                        </div>
                        <button onClick={() => handleRemoveMember(m.membershipId)} className="btn btn-danger btn-sm">Remove</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "responses" && (
              <div>
                {responsesLoading ? (
                  <div style={{ padding: 32, textAlign: "center" as const }}><LoadingSpinner /></div>
                ) : responses.length === 0 ? (
                  <div style={{ padding: "40px 24px", textAlign: "center" as const, color: "var(--muted)", fontSize: 14 }}>No responses yet.</div>
                ) : (
                  <div>
                    {responses.map((r) => (
                      <div key={r.id} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
                        <p style={{ fontSize: 14, color: "var(--ink)", margin: "0 0 6px", lineHeight: 1.5 }}>{r.message}</p>
                        <div style={{ fontSize: 11, color: "var(--faint)" }}><TimeDisplay iso={r.createdAt} /></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
