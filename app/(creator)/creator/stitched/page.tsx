"use client";

import { useEffect, useState, useCallback } from "react";
import type { StitchResponse } from "@/lib/types/api";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import StitchedItem from "@/components/public/StitchedItem";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

export default function CreatorStitchedPage() {
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const [identityResolved, setIdentityResolved] = useState(false);

  useEffect(() => {
    const identity = getDevIdentity();
    setCreatorId(identity.creatorId);
    setIdentityResolved(true);
  }, []);

  const fetchStitches = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<StitchResponse[]>(
        `/api/stitches?creatorId=${encodeURIComponent(id)}`
      );
      setStitches(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        try {
          const all = await apiClient.get<StitchResponse[]>("/api/stitches");
          setStitches(all.filter((s) => s.creatorId === id));
        } catch (fallback) {
          if (fallback instanceof ApiError) {
            setError(fallback.message);
          } else {
            setError("Failed to load stitched answers.");
          }
        }
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load stitched answers.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!identityResolved) return;
    if (creatorId) {
      fetchStitches(creatorId);
    } else {
      setLoading(false);
    }
  }, [identityResolved, creatorId, fetchStitches]);

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <h1
        style={{
          fontSize: "var(--font-2xl)",
          fontWeight: 700,
          color: "var(--color-text)",
          marginBottom: "var(--space-xs)",
        }}
      >
        Stitched Answers
      </h1>
      <p
        style={{
          fontSize: "var(--font-base)",
          color: "var(--color-text-faint)",
          marginBottom: "var(--space-2xl)",
        }}
      >
        Public answers you&apos;ve published. Fan identity is never shown.
      </p>

      {!creatorId && (
        <div
          style={{
            padding: "var(--space-lg)",
            background: "var(--color-warn-light)",
            border: "1px solid var(--color-warn-border)",
            borderRadius: "var(--radius-lg)",
            fontSize: "var(--font-md)",
            color: "var(--color-warn)",
            marginBottom: "var(--space-lg)",
          }}
        >
          Set a Creator ID via the 🔧 Dev ID panel to view your stitches.
        </div>
      )}

      {error && (
        <div style={{ marginBottom: "var(--space-lg)" }}>
          <ErrorBanner
            message={error}
            onRetry={() => creatorId && fetchStitches(creatorId)}
          />
        </div>
      )}

      {creatorId && stitches.length === 0 && !error && (
        <EmptyState message="No stitched answers yet. Stitch a whisper from your inbox to create one." />
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-lg)",
        }}
      >
        {stitches.map((s) => (
          <StitchedItem key={s.id} stitch={s} />
        ))}
      </div>
    </div>
  );
}
