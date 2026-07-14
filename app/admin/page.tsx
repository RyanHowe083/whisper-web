"use client";

import Link from "next/link";

export default function AdminPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Admin</h1>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>Only release-ready moderation tools are shown.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
        {[
          { href: "/admin/moderation", label: "Moderation Queue", desc: "Review reported content" },
        ].map(({ href, label, desc }) => (
          <Link key={href} href={href} style={{
            display: "block", padding: 20, border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)", background: "var(--surface)",
            textDecoration: "none", transition: "all var(--fast)",
          }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>{desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

