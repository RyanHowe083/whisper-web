"use client";

import Link from "next/link";

export default function FanCirclesPage() {
  return (
    <div className="page-wrap" style={{ maxWidth: 640 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>Circles</h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Exclusive creator communities where members can see each other's responses.</p>
      </div>
      <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 14 }}>⭕</div>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--ink)", marginBottom: 10 }}>Join a Circle</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.65, maxWidth: 380, margin: "0 auto 20px" }}>
          Creators can invite you to their Circle. Once you're in, you'll see responses from other Circle members — with their permission.
        </p>
        <Link href="/search" className="btn btn-primary">Find Creators</Link>
      </div>
      <div className="privacy-notice" style={{ marginTop: 24 }}>
        ⭕ Circle responses are visible only to members. Private Whispers remain creator-only.
      </div>
    </div>
  );
}

