"use client";

import Link from "next/link";

export default function FanClipsPage() {
  return (
    <div className="page-wrap" style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>Clips</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Short clips from creator streams, approved and attributed.</p>
      </div>
      <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 14 }}>🎬</div>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--ink)", marginBottom: 10 }}>Explore Clips</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.65, maxWidth: 380, margin: "0 auto 20px" }}>
          Clips from your favorite creators appear here. Each clip is approved by the original creator and always shows full attribution.
        </p>
        <Link href="/search" className="btn btn-primary">Find Creators</Link>
      </div>
    </div>
  );
}

