"use client";

import { useEffect, useState, useCallback } from "react";
import type { FanInboxItemResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import FanInboxItem from "@/components/fan/FanInboxItem";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

export default function FanInboxPage() {
  const [items, setItems] = useState<FanInboxItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInbox = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<FanInboxItemResponse[]>("/api/fan/inbox");
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load inbox.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  if (loading) return <LoadingSpinner />;

  const newCount = items.filter((i) => i.status === "CREATED").length;
  const repliedCount = items.filter((i) => i.status === "REPLIED").length;
  const stitchedCount = items.filter((i) => i.status === "STITCHED").length;

  return (
    <div style={{ maxWidth: "var(--content-wide)", margin: "0 auto", padding: "40px 24px" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>My Whispers</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>Track what you sent privately and how creators responded.</p>
      </div>

      {items.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: 12, marginBottom: 28 }}>
          {[
            { count: newCount, label: "Waiting", cls: "chip chip-new" },
            { count: repliedCount, label: "Replied", cls: "chip chip-replied" },
            { count: stitchedCount, label: "Answered Publicly", cls: "chip chip-public" },
          ].map(({ count, label, cls }) => (
            <div key={label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "18px 16px", boxShadow: "var(--shadow-sm)", textAlign: "center" as const }}>
              <div style={{ fontSize: 30, fontWeight: 850, color: "var(--ink)", letterSpacing: "-.04em", lineHeight: 1, marginBottom: 6 }}>{count}</div>
              <span className={cls}>{label}</span>
            </div>
          ))}
        </div>
      )}

      {error && <div style={{ marginBottom: 16 }}><ErrorBanner message={error} onRetry={fetchInbox} /></div>}

      {items.length === 0 && !error && (
        <EmptyState message="No whispers yet." sub="Find a creator and send your first private Whisper." icon="🔒" />
      )}

      {items.length > 0 && (
        <div>
          {items.map((item) => <FanInboxItem key={item.whisperId} item={item} />)}
        </div>
      )}

      <p style={{ marginTop: 40, fontSize: 12, color: "var(--faint)", textAlign: "center" as const }}>
        🔒 Whispers are private. Only creators see what you send.
      </p>
    </div>
  );
}
