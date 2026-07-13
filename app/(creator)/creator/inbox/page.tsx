"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { WhisperResponse } from "@/lib/types/api";
import WhisperListItem from "@/components/creator/WhisperListItem";
import WhisperDetail from "@/components/creator/WhisperDetail";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";

type Filter = "unread" | "all" | "answered";

export default function CreatorInboxPage() {
  const [items, setItems] = useState<WhisperResponse[]>([]);
  const [selected, setSelected] = useState<WhisperResponse | null>(null);
  const [filter, setFilter] = useState<Filter>("unread");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<WhisperResponse[]>("/api/creator/whispers");
      setItems(data);
      setSelected((current) => data.find((item) => item.id === current?.id) ?? data[0] ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Just for You could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((item) => filter === "all" || filter === "unread" && item.status === "CREATED" || filter === "answered" && (item.status === "REPLIED" || item.status === "STITCHED")), [filter, items]);

  if (loading) return <div className="studio-page"><LoadingSpinner /></div>;

  return (
    <div className="studio-page">
      <header style={{ marginBottom: 24 }}>
        <p className="label-micro" style={{ color: "var(--purple)", marginBottom: 7 }}>Creator inbox</p>
        <h1 className="page-title" style={{ marginBottom: 8 }}>Just for You</h1>
        <p style={{ color: "var(--muted)", maxWidth: 620 }}>Creator-only messages. Respond privately, moderate safely, or create an anonymous Public Answer.</p>
      </header>
      {error && <ErrorBanner message={error} onRetry={load} />}
      <div className="privacy-lock" role="note" style={{ marginBottom: 18 }}><Icon name="shield" /><span>Public Answers include only the edited public prompt and your response. Sender identity is never included in the public payload.</span></div>
      <div className="surface" style={{ overflow: "hidden" }}>
        <div className="tabs" role="tablist" aria-label="Message filters">
          {(["unread", "all", "answered"] as Filter[]).map((value) => <button key={value} role="tab" aria-selected={filter === value} className={`tab ${filter === value ? "active" : ""}`} onClick={() => setFilter(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}
        </div>
        <div className="creator-inbox-grid" style={{ display: "grid", gridTemplateColumns: "minmax(260px, 36%) minmax(0, 1fr)", minHeight: 560 }}>
          <section aria-label="Creator-only messages" style={{ borderRight: "1px solid var(--border)", overflowY: "auto" }}>
            {filtered.length === 0 ? <EmptyState message="Nothing here yet" sub={filter === "unread" ? "New creator-only messages will appear here." : "No messages match this filter."} /> : filtered.map((item) => <WhisperListItem key={item.id} whisper={item} selected={selected?.id === item.id} onSelect={setSelected} />)}
          </section>
          <section aria-label="Selected message" style={{ minWidth: 0, overflowY: "auto" }}>
            {selected ? <WhisperDetail key={selected.id} whisper={selected} onStitchComplete={load} onBack={() => setSelected(null)} /> : <EmptyState message="Select a message" sub="Choose a creator-only message to respond or create a Public Answer." />}
          </section>
        </div>
      </div>
    </div>
  );
}
