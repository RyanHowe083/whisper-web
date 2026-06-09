"use client";

import { useEffect, useState, useCallback } from "react";
import type { StitchResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import StitchedItem from "@/components/public/StitchedItem";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

export default function CreatorStitchedPage() {
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStitches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<StitchResponse[]>("/api/creator/stitches");
      setStitches(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load stitched answers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStitches();
  }, [fetchStitches]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 28 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Public Archive</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Answers stitched from private Whispers. Fan identity is never shown.</p>
      </div>

      <div className="privacy-notice" style={{ marginBottom: 28 }}>
        🎭 Fan identity is never shown in stitched answers.
      </div>

      {error && <div style={{ marginBottom: 20 }}><ErrorBanner message={error} onRetry={fetchStitches} /></div>}

      {stitches.length === 0 && !error && (
        <EmptyState message="No stitched answers yet." sub="Stitch a whisper from your inbox to publish a public answer." />
      )}

      <div style={{ display: "flex", flexDirection: "column" as const, gap: 16 }}>
        {stitches.map((s) => <StitchedItem key={s.id} stitch={s} />)}
      </div>
    </div>
  );
}
