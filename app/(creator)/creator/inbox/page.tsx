"use client";

import { useEffect, useState, useCallback } from "react";
import type { WhisperResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import WhisperListItem from "@/components/creator/WhisperListItem";
import WhisperDetail from "@/components/creator/WhisperDetail";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

type Filter = "all" | "new" | "replied" | "stitched";

export default function CreatorInboxPage() {
  const [whispers, setWhispers] = useState<WhisperResponse[]>([]);
  const [selected, setSelected] = useState<WhisperResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const fetchWhispers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<WhisperResponse[]>("/api/creator/whispers");
      setWhispers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load whispers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWhispers(); }, [fetchWhispers]);

  const handleStitchComplete = (whisperId: string) => {
    setWhispers((prev) => prev.map((w) => w.id === whisperId ? { ...w, status: "STITCHED" } : w));
    setSelected((prev) => prev?.id === whisperId ? { ...prev, status: "STITCHED" } : prev);
  };

  if (loading) return <LoadingSpinner />;

  const counts = {
    all: whispers.length,
    new: whispers.filter((w) => w.status === "CREATED").length,
    replied: whispers.filter((w) => w.status === "REPLIED").length,
    stitched: whispers.filter((w) => w.status === "STITCHED").length,
  };

  const filtered = filter === "all" ? whispers
    : filter === "new" ? whispers.filter((w) => w.status === "CREATED")
    : filter === "replied" ? whispers.filter((w) => w.status === "REPLIED")
    : whispers.filter((w) => w.status === "STITCHED");

  const filterBtn = (f: Filter, label: string, count: number, chipCls: string) => (
    <button
      key={f}
      onClick={() => setFilter(f)}
      style={{
        display: "flex", alignItems: "center", gap: 7,
        padding: "7px 14px", border: "1.5px solid",
        borderColor: filter === f ? "var(--purple)" : "var(--border)",
        borderRadius: "var(--radius-pill)", background: filter === f ? "var(--soft-lavender)" : "var(--surface)",
        cursor: "pointer", fontSize: 13, fontWeight: filter === f ? 700 : 500,
        color: filter === f ? "var(--purple)" : "var(--slate)", transition: "all var(--fast)",
      }}
    >
      {label}
      {count > 0 && <span className={chipCls} style={{ fontSize: 10, padding: "2px 7px" }}>{count}</span>}
    </button>
  );

  return (
    <div className="studio-page">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" as const }}>
        <h1 style={{ fontSize: "clamp(22px,3vw,30px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", margin: 0 }}>Inbox</h1>
        {counts.new > 0 && <span className="chip chip-new">{counts.new} new</span>}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" as const }}>
        {filterBtn("all", "All", counts.all, "chip")}
        {filterBtn("new", "New", counts.new, "chip chip-new")}
        {filterBtn("replied", "Replied", counts.replied, "chip chip-replied")}
        {filterBtn("stitched", "Stitched", counts.stitched, "chip chip-public")}
      </div>

      {error && <div style={{ marginBottom: 16 }}><ErrorBanner message={error} onRetry={fetchWhispers} /></div>}

      {whispers.length === 0 && !error && <EmptyState message="No whispers yet." sub="When fans send you whispers they'll appear here." icon="🔒" />}

      {whispers.length > 0 && (
        <div className="card-surface" style={{
          display: "grid",
          gridTemplateColumns: selected ? "320px 1fr" : "1fr",
          overflow: "hidden",
          minHeight: 480,
          maxHeight: "calc(100vh - 260px)",
        }}>
          <div style={{ borderRight: selected ? "1px solid var(--border)" : "none", overflowY: "auto" as const }}>
            {filtered.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center" as const, color: "var(--muted)", fontSize: 14 }}>
                No whispers in this filter.
              </div>
            ) : filtered.map((w) => (
              <WhisperListItem key={w.id} whisper={w} selected={selected?.id === w.id} onSelect={setSelected} />
            ))}
          </div>
          {selected ? (
            <div style={{ overflowY: "auto" as const }}>
              <WhisperDetail key={selected.id} whisper={selected} onStitchComplete={handleStitchComplete} onBack={() => setSelected(null)} />
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "var(--faint)", fontSize: 14, padding: 40 }}>
              Select a whisper to view and respond
            </div>
          )}
        </div>
      )}
    </div>
  );
}
