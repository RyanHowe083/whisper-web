"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { StitchResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import StitchedItem from "@/components/public/StitchedItem";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

export default function CreatorStitchedPage() {
  const params = useParams<{ creatorId: string }>();
  const creatorId = params.creatorId;

  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStitches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<StitchResponse[]>(
        `/api/stitches?creatorId=${encodeURIComponent(creatorId)}`
      );
      setStitches(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        try {
          const all = await apiClient.get<StitchResponse[]>("/api/stitches");
          setStitches(all.filter((s) => s.creatorId === creatorId));
        } catch (fallbackErr) {
          setError(fallbackErr instanceof ApiError ? fallbackErr.message : "Failed to load Public Answers.");
        }
      } else {
          setError(err instanceof ApiError ? err.message : "Failed to load Public Answers.");
      }
    } finally {
      setLoading(false);
    }
  }, [creatorId]);

  useEffect(() => {
    fetchStitches();
  }, [fetchStitches]);

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: "var(--content-max)", margin: "0 auto", padding: "40px 24px" }}>
      <Link
        href={`/c/${encodeURIComponent(creatorId)}`}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--muted)", textDecoration: "none", marginBottom: 32, fontWeight: 500 }}
      >
        ← Back to creator
      </Link>

      <h1 style={{ fontSize: "clamp(24px, 4vw, 34px)", fontWeight: 800, color: "var(--ink)", marginBottom: 8, letterSpacing: "-.03em" }}>
        Public Answers
      </h1>
      <p style={{ fontSize: 15, color: "var(--faint)", marginBottom: 36 }}>
          Curated answers from creator-only messages. Sender identity is never shown.
      </p>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBanner message={error} onRetry={fetchStitches} />
        </div>
      )}

      {stitches.length === 0 && !error && (
          <EmptyState message="No Public Answers yet." sub="This creator has not published an anonymous answer yet." />
      )}

      <div style={{ display: "flex", flexDirection: "column" as const, gap: 16 }}>
        {stitches.map((s) => (
          <StitchedItem key={s.id} stitch={s} creatorId={creatorId} />
        ))}
      </div>

      {stitches.length > 0 && (
        <div style={{ textAlign: "center" as const, marginTop: 52, padding: "32px 28px", background: "var(--private-gradient)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-lg)" }}>
          <p style={{ fontSize: 15, color: "var(--slate)", marginBottom: 20 }}>
            Have a question of your own?
          </p>
          <Link href={`/c/${encodeURIComponent(creatorId)}`} className="btn btn-primary">
              Send a creator-only message
          </Link>
        </div>
      )}
    </div>
  );
}
