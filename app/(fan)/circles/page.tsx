"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { FanCircleResponse, CircleResponseItem } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

export default function FanCirclesPage() {
  const [circles, setCircles] = useState<FanCircleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<FanCircleResponse | null>(null);
  const [responses, setResponses] = useState<CircleResponseItem[]>([]);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchCircles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<FanCircleResponse[]>("/api/fan/circles");
      setCircles(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Set a fan identity in the Dev panel to see your circles.");
      } else {
        setError(err instanceof ApiError ? err.message : "Failed to load circles.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCircles(); }, [fetchCircles]);

  const handleSelect = async (circle: FanCircleResponse) => {
    setSelected(circle);
    setResponses([]);
    setResponsesLoading(true);
    setSubmitError(null);
    setMessage("");
    try {
      const data = await apiClient.get<CircleResponseItem[]>(`/api/fan/circles/${circle.circleId}/responses`);
      setResponses(data);
    } catch {
      setResponses([]);
    } finally {
      setResponsesLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !message.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const item = await apiClient.post<CircleResponseItem>(`/api/fan/circles/${selected.circleId}/responses`, { message: message.trim() });
      setResponses((prev) => [item, ...prev]);
      setMessage("");
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Failed to submit.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  return (
    <div className="page-wrap" style={{ maxWidth: 860 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>Circles</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Exclusive creator communities where members can see each other's responses.</p>
      </div>

      {error && (
        <div style={{ padding: "12px 16px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius)", color: "var(--warning)", fontSize: 14, marginBottom: 20 }}>
          {error}
        </div>
      )}

      {!error && circles.length === 0 && (
        <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>⭕</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--ink)", marginBottom: 10 }}>No circles yet</h2>
          <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.65, maxWidth: 380, margin: "0 auto 20px" }}>
            Creators can invite you to their Circle. Once you're in, you'll see responses from other members.
          </p>
          <Link href="/search" className="btn btn-primary">Find Creators</Link>
        </div>
      )}

      {circles.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: selected ? "260px 1fr" : "1fr", gap: 20 }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", marginBottom: 12 }}>Your Circles ({circles.length})</h2>
            {circles.map((c) => (
              <div
                key={c.circleId}
                onClick={() => handleSelect(c)}
                className="card-surface"
                style={{
                  padding: "14px 16px", marginBottom: 8, cursor: "pointer",
                  borderLeft: selected?.circleId === c.circleId ? "3px solid var(--purple)" : "none",
                  background: selected?.circleId === c.circleId ? "var(--soft-lavender)" : undefined,
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", marginBottom: 3 }}>⭕ {c.name}</div>
                {c.description && <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 4px", lineHeight: 1.4 }}>{c.description}</p>}
                <div style={{ fontSize: 11, color: "var(--faint)" }}>Joined <TimeDisplay iso={c.joinedAt} /></div>
              </div>
            ))}
          </div>

          {selected && (
            <div className="card-surface" style={{ overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 2 }}>{selected.name}</div>
                {selected.description && <div style={{ fontSize: 13, color: "var(--muted)" }}>{selected.description}</div>}
              </div>

              <form onSubmit={handleSubmit} style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 10 }}>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share something with this circle…"
                  className="field-textarea"
                  rows={2}
                  maxLength={2000}
                  style={{ flex: 1, resize: "none" as const }}
                />
                <button type="submit" disabled={submitting || !message.trim()} className="btn btn-primary btn-sm" style={{ alignSelf: "flex-end" }}>
                  {submitting ? "…" : "Post"}
                </button>
              </form>
              {submitError && (
                <div style={{ padding: "8px 20px", background: "var(--danger-soft)", color: "var(--danger)", fontSize: 13 }}>{submitError}</div>
              )}

              {responsesLoading ? (
                <div style={{ padding: 32, textAlign: "center" as const }}><LoadingSpinner /></div>
              ) : responses.length === 0 ? (
                <div style={{ padding: "32px 24px", textAlign: "center" as const, color: "var(--muted)", fontSize: 14 }}>
                  No responses yet. Be the first to share!
                </div>
              ) : (
                <div>
                  {responses.map((r) => (
                    <div key={r.id} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
                      <p style={{ fontSize: 14, color: "var(--ink)", margin: "0 0 6px", lineHeight: 1.5 }}>{r.message}</p>
                      <div style={{ fontSize: 11, color: "var(--faint)" }}><TimeDisplay iso={r.createdAt} /></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="privacy-notice" style={{ marginTop: 24 }}>
        ⭕ Circle responses are visible only to members. Private Whispers remain creator-only.
      </div>
    </div>
  );
}
