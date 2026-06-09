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
    apiClient.get<LiveSessionResponse[]>("/api/live/active").catch(() => []).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  return (
    <div className="page-wrap" style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>Live Sessions</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Send private Whispers to creators during their live streams.</p>
      </div>
      <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 14 }}>🎙️</div>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--ink)", marginBottom: 10 }}>No live sessions right now</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.65, maxWidth: 380, margin: "0 auto 20px" }}>
          Follow your favorite creators to get notified when they go live. Use the link they share to join and send private Whispers.
        </p>
        <Link href="/search" className="btn btn-primary">Find Creators</Link>
      </div>
      <div className="privacy-notice" style={{ marginTop: 24 }}>
        🔒 Your live Whispers are private to the creator unless they choose to feature them.
      </div>
    </div>
  );
}

