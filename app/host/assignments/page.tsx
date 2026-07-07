"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { ClipperAssignmentResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import AvatarDisplay from "@/components/AvatarDisplay";
import Link from "next/link";

export default function HostAssignmentsPage() {
  const [assignments, setAssignments] = useState<ClipperAssignmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<ClipperAssignmentResponse[]>("/api/host/clips/assignments")
      .then(setAssignments)
      .catch(() => setError("Failed to load assignments."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="studio-page"><LoadingSpinner /></div>;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Assignments</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>Creators who have approved you as a clipper.</p>
      </div>
      {error && <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>{error}</div>}
      {assignments.length === 0 ? (
        <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>📋</div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>No assignments yet</h3>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
            Creators approve clippers through their studio. Once approved, your assignments will appear here.
          </p>
        </div>
      ) : (
        <div className="card-surface" style={{ overflow: "hidden" }}>
          {assignments.map((a, i) => (
            <div key={a.creatorId + i} style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
              <AvatarDisplay avatarUrl={a.creatorAvatarUrl} name={a.creatorDisplayName ?? "Creator"} size={44} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{a.creatorDisplayName ?? "Unknown Creator"}</div>
                <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}>Role: {a.role}</div>
              </div>
              <Link href={`/c/${a.creatorId}`} className="btn btn-ghost btn-sm">View Profile →</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

