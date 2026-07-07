"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import type { LiveSessionResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

export default function FanLivePage() {
  const [liveSessions, setLiveSessions] = useState<LiveSessionResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get<LiveSessionResponse[]>("/api/live/active")
      .then(setLiveSessions)
      .catch(() => setLiveSessions([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  return (
    <div className="page-wrap" style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>Live Sessions</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Send private Whispers to creators during their live streams.</p>
      </div>

      {liveSessions.length === 0 ? (
        <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>🎙️</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--ink)", marginBottom: 10 }}>No live sessions right now</h2>
          <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.65, maxWidth: 380, margin: "0 auto 20px" }}>
            Follow your favorite creators to get notified when they go live. Use the link they share to join and send private Whispers.
          </p>
          <Link href="/search" className="btn btn-primary">Find Creators</Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 12 }}>
          {liveSessions.map((s) => (
            <Link
              key={s.id}
              href={`/live/${s.id}`}
              style={{ textDecoration: "none" }}
            >
              <div className="card" style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: 16, cursor: "pointer" }}>
                <div style={{ width: 44, height: 44, borderRadius: "var(--radius-sm)", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                  🎙️
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--success)", padding: "2px 8px", background: "var(--success-soft)", borderRadius: "var(--radius-pill)" }}>● LIVE</span>
                    <span style={{ fontSize: 11, color: "var(--faint)" }}>{s.whisperCount} whispers</span>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 2 }}>{s.title}</div>
                  {s.description && <div style={{ fontSize: 13, color: "var(--muted)" }}>{s.description}</div>}
                  <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 4 }}>Started <TimeDisplay iso={s.startedAt ?? s.createdAt} /></div>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <span className="btn btn-primary btn-sm">Join →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="privacy-notice" style={{ marginTop: 24 }}>
        🔒 Your live Whispers are private to the creator unless they choose to feature them.
      </div>
    </div>
  );
}
