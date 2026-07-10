"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CreatorSearchResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import FollowButton from "@/components/FollowButton";
import LoadingSpinner from "@/components/LoadingSpinner";

function CreatorCard({ creator }: { creator: CreatorSearchResponse }) {
  return (
    <div className="card card-lift" style={{ overflow: "visible", position: "relative" }}>
      <div
        style={{
          height: 80,
          background: creator.coverImageUrl
            ? `url(${creator.coverImageUrl}) center/cover no-repeat`
            : "var(--hero-gradient)",
          borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
          overflow: "hidden",
        }}
      />
      <div style={{ padding: "0 20px 20px", position: "relative" }}>
        <div style={{ marginTop: -28, marginBottom: 12 }}>
          <AvatarDisplay
            name={creator.displayName}
            avatarUrl={creator.avatarUrl}
            size={56}
            borderRadius="var(--radius)"
            border="3px solid var(--surface)"
            shadow="var(--shadow-purple)"
          />
        </div>
        <h3 style={{ fontSize: 17, fontWeight: 800, color: "var(--ink)", margin: 0, letterSpacing: "-.02em", marginBottom: 2 }}>
          {creator.displayName}
        </h3>
        {creator.tagline && (
          <p style={{ fontSize: 12, color: "var(--purple)", fontWeight: 600, margin: "0 0 6px" }}>
            {creator.tagline}
          </p>
        )}
        {creator.bio && (
          <p style={{ fontSize: 13, color: "var(--slate)", lineHeight: 1.5, margin: "0 0 12px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
            {creator.bio}
          </p>
        )}
        {creator.whispersEnabled && (
          <div style={{ marginBottom: 10 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, color: "var(--success)", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-pill)", padding: "2px 10px" }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
              Accepting replies
            </span>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" as const }}>
          <Link href={`/c/${encodeURIComponent(creator.creatorId)}`} className="btn btn-secondary btn-sm">
            View Profile
          </Link>
          {creator.whispersEnabled && (
            <Link href={`/c/${encodeURIComponent(creator.creatorId)}`} className="btn btn-primary btn-sm">
              🔒 Ask Privately
            </Link>
          )}
          <FollowButton creatorId={creator.creatorId} initialFollowing={creator.followedByCurrentUser} />
        </div>
      </div>
    </div>
  );
}

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<CreatorSearchResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doSearch = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const data = await apiClient.get<CreatorSearchResponse[]>(`/api/creators/search?q=${encodeURIComponent(q)}`);
      setResults(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Search failed.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQ) {
      doSearch(initialQ);
    } else {
      doSearch("");
    }
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(value);
    }, 300);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    doSearch(query);
  };

  return (
    <div className="page-wrap-wide">
      <div style={{ marginBottom: 36, textAlign: "center" as const }}>
        <h1 style={{ fontSize: "clamp(28px,4vw,42px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", margin: "0 0 8px" }}>
          Find creators
        </h1>
        <p style={{ fontSize: 16, color: "var(--slate)", margin: 0 }}>
          Search for creators accepting private Whispers.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ marginBottom: 36, maxWidth: 540, margin: "0 auto 36px" }}>
        <div style={{ position: "relative" }}>
          <input
            type="text"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Search by name, topic, or creative focus…"
            className="field-input"
            style={{ paddingRight: 48, fontSize: 16 }}
            autoFocus
          />
          <button
            type="submit"
            style={{
              position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
              background: "none", border: "none", cursor: "pointer", fontSize: 18, padding: 4,
            }}
          >
            🔍
          </button>
        </div>
      </form>

      {loading && (
        <div style={{ textAlign: "center" as const, padding: 40 }}>
          <LoadingSpinner />
        </div>
      )}

      {error && (
        <div style={{ textAlign: "center" as const, color: "var(--danger)", padding: "20px 0" }}>
          {error}
        </div>
      )}

      {!loading && !error && searched && results.length === 0 && (
        <div style={{ textAlign: "center" as const, padding: "48px 24px" }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🔍</div>
          <p style={{ fontSize: 15, color: "var(--muted)", margin: 0 }}>
            {query ? "No creators found. Try a different name or topic." : "Search creators by name, topic, or creative focus."}
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {results.map((c) => (
            <CreatorCard key={c.creatorId} creator={c} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="page-wrap-wide"><LoadingSpinner /></div>}>
      <SearchContent />
    </Suspense>
  );
}
