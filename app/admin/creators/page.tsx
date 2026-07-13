"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import type { CreatorSearchResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import AvatarDisplay from "@/components/AvatarDisplay";

export default function AdminCreatorsPage() {
  const [creators, setCreators] = useState<CreatorSearchResponse[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = query ? `?q=${encodeURIComponent(query)}` : "";
      const data = await apiClient.get<CreatorSearchResponse[]>(`/api/admin/creators${params}`);
      setCreators(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load creators");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(q);
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>Creators</h1>
      <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, bio, tagline…"
          style={{ flex: 1, padding: "8px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13 }}
        />
        <button type="submit" style={{ padding: "8px 16px", background: "var(--purple)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
          Search
        </button>
      </form>
      {error && <ErrorBanner message={error} onRetry={() => load(q)} />}
      {loading && <LoadingSpinner />}
      {!loading && creators.length === 0 && <EmptyState icon="profile" message="No creators found" />}
      {!loading && creators.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {creators.map((c) => (
            <div key={c.creatorId} style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, border: "1px solid var(--border)", borderRadius: "var(--radius-md)", background: "var(--surface)" }}>
              <AvatarDisplay avatarUrl={c.avatarUrl} name={c.displayName} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "var(--ink)" }}>{c.displayName}</div>
                {c.tagline && <div style={{ fontSize: 12, color: "var(--muted)" }}>{c.tagline}</div>}
                <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2 }}>ID: {c.creatorId}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Link href={`/c/${c.creatorId}`} style={{ fontSize: 12, color: "var(--purple)", textDecoration: "none", fontWeight: 600 }}>
                  View Profile
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

