"use client";

export default function HostAssignmentsPage() {
  return (
    <div className="studio-page">
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Assignments</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>Creators who have approved you as a clipper.</p>
      </div>
      <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 14 }}>📋</div>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>No assignments yet</h3>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
          Creators approve clippers through their studio. Once approved, your assignments will appear here.
        </p>
      </div>
    </div>
  );
}

