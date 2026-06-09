"use client";

import Link from "next/link";

export default function CreatorLivePage() {
  return (
    <div className="studio-page">
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Live Sessions</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Host live Whisper sessions for real-time fan interaction.</p>
      </div>
      <div className="card" style={{ padding: "56px 32px", textAlign: "center" as const, maxWidth: 520 }}>
        <div style={{ fontSize: 44, marginBottom: 16 }}>🎙️</div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 10 }}>Live Whisper Sessions</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.65, marginBottom: 24, maxWidth: 380, margin: "0 auto 24px" }}>
          Create a live session and fans can send private Whispers in real time. You control what gets featured or answered publicly.
        </p>
        <div style={{ padding: "10px 16px", background: "var(--soft-lavender)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--purple)", fontWeight: 500 }}>
          Coming soon · Phase 5
        </div>
      </div>
    </div>
  );
}

