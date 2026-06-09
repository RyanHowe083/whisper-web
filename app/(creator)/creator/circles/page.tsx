"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CircleResponse, CircleMemberResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

export default function CreatorCirclesPage() {
  const [circles, setCircles] = useState<CircleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedCircle, setSelectedCircle] = useState<CircleResponse | null>(null);
  const [members, setMembers] = useState<CircleMemberResponse[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);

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

  const handleSelectCircle = (circle: CircleResponse) => {
    setSelectedCircle(circle);
    fetchMembers(circle.id);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await apiClient.post<CircleResponse>("/api/creator/circles", { name: newName.trim(), description: newDesc.trim() });
      setCircles((prev) => [created, ...prev]);
      setNewName("");
      setNewDesc("");
      setShowCreate(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create circle.");
    } finally {
      setCreating(false);
    }
  };

  const handleRemoveMember = async (membershipId: string) => {
    if (!selectedCircle) return;
    try {
      await apiClient.delete(`/api/creator/circles/${selectedCircle.id}/members/${membershipId}`);
      setMembers((prev) => prev.filter((m) => m.membershipId !== membershipId));
      setCircles((prev) => prev.map((c) => c.id === selectedCircle.id ? { ...c, memberCount: c.memberCount - 1 } : c));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove member.");
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 8 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Circles</h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
          Exclusive groups where selected members can see each other's responses.
        </p>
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
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Inner Circle"
                  className="field-input"
                  maxLength={100}
                  required
                />
              </div>
              <div>
                <label className="field-label">Description</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What is this circle for?"
                  className="field-textarea"
                  rows={2}
                  maxLength={500}
                />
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

            {membersLoading ? (
              <div style={{ padding: 32, textAlign: "center" as const }}><LoadingSpinner /></div>
            ) : members.length === 0 ? (
              <div style={{ padding: "40px 24px", textAlign: "center" as const, color: "var(--muted)", fontSize: 14 }}>
                No members yet. Add fans by their user ID.
              </div>
            ) : (
              <div>
                {members.map((m) => (
                  <div key={m.membershipId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: "1px solid var(--border)", gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)", fontFamily: "monospace" }}>{m.userId}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {m.role} · Joined <TimeDisplay iso={m.joinedAt} />
                      </div>
                    </div>
                    <button onClick={() => handleRemoveMember(m.membershipId)} className="btn btn-danger btn-sm">
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

