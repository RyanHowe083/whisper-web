"use client";

import { apiClient } from "@/lib/api/client";
import { useEffect, useState } from "react";
import type { ClipResponse, ClipperAssignmentResponse } from "@/lib/types/api";
import Link from "next/link";

export default function HostDashboardPage() {
  const [assignmentCount, setAssignmentCount] = useState<number | null>(null);
  const [clipCount, setClipCount] = useState<number | null>(null);

  useEffect(() => {
    apiClient.get<ClipResponse[]>("/api/host/clips")
      .then((data) => setClipCount(data.length))
      .catch(() => setClipCount(0));
    apiClient.get<ClipperAssignmentResponse[]>("/api/host/clips/assignments")
      .then((data) => setAssignmentCount(data.length))
      .catch(() => setAssignmentCount(0));
  }, []);

  const cards = [
    { label: "My Clips", count: clipCount, href: "/host/clips", icon: "🎬" },
    { label: "Assignments", count: assignmentCount, href: "/host/assignments", icon: "📋" },
  ];

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 32 }}>
        <div className="label-micro" style={{ marginBottom: 6 }}>Host Studio</div>
        <h1 style={{ fontSize: "clamp(24px,3.5vw,34px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", margin: 0 }}>Dashboard</h1>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 32 }}>
        {cards.map((card) => (
          <Link key={card.href} href={card.href} style={{ textDecoration: "none" }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "22px 20px", boxShadow: "var(--shadow-sm)", cursor: "pointer", transition: "box-shadow var(--fast)" }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{card.icon}</div>
              <div style={{ fontSize: 28, fontWeight: 850, color: "var(--ink)", letterSpacing: "-.04em", lineHeight: 1, marginBottom: 4 }}>
                {card.count === null ? "—" : card.count}
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>{card.label}</div>
            </div>
          </Link>
        ))}
      </div>
      {assignmentCount === 0 && clipCount === 0 && (
        <div className="card" style={{ padding: "32px 24px", textAlign: "center" as const }}>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
            When creators approve you as a clipper, your assignments and clips will appear here.
          </p>
        </div>
      )}
    </div>
  );
}

