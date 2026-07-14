"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ModerationFlagItem } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

export default function AdminModerationPage() {
  const [flags, setFlags] = useState<ModerationFlagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<ModerationFlagItem[]>("/api/admin/moderation");
      setFlags(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load moderation queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const resolve = async (flagId: string, resolution: "RESOLVED" | "DISMISSED") => {
    setResolving(flagId);
    try {
      await apiClient.post(`/api/admin/moderation/${flagId}/resolve`, { resolution });
      setFlags((prev) => prev.filter((f) => f.id !== flagId));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The moderation action could not be saved");
    } finally {
      setResolving(null);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24 }}>Moderation Queue</h1>
      {flags.length === 0 && <EmptyState icon="check" message="Queue is clear" sub="No pending reports." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {flags.map((flag) => (
          <div key={flag.id} style={{
            padding: 16, border: "1px solid var(--border)", borderRadius: "var(--radius-md)",
            background: "var(--surface)", display: "flex", flexDirection: "column", gap: 8,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between", flexWrap: "wrap" }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 700, background: "var(--soft-lavender)", color: "var(--purple)", padding: "2px 8px", borderRadius: "var(--radius-pill)", marginRight: 8 }}>{flag.contentType}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>{flag.reason}</span>
              </div>
              <time dateTime={flag.createdAt} style={{ fontSize: 12, color: "var(--muted)" }}>{new Date(flag.createdAt).toLocaleString()}</time>
            </div>
            <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>Content ID: {flag.contentId}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => resolve(flag.id, "RESOLVED")}
                disabled={resolving === flag.id}
                style={{ fontSize: 13, fontWeight: 600, padding: "6px 14px", borderRadius: "var(--radius-pill)", border: "none", background: "var(--purple)", color: "#fff", cursor: "pointer" }}
              >
                Resolve
              </button>
              <button
                onClick={() => resolve(flag.id, "DISMISSED")}
                disabled={resolving === flag.id}
                style={{ fontSize: 13, fontWeight: 600, padding: "6px 14px", borderRadius: "var(--radius-pill)", border: "1px solid var(--border)", background: "transparent", color: "var(--muted)", cursor: "pointer" }}
              >
                Dismiss
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}




