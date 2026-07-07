"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAuthState } from "@/lib/identity/auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const auth = getAuthState();
    if (auth.role === "ADMIN") {
      setAuthorized(true);
    }
    setChecked(true);
  }, []);

  if (!checked) return null;

  if (!authorized) {
    return (
      <div style={{ padding: 40, textAlign: "center" }}>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>Admin access required.</p>
        <Link href="/" style={{ color: "var(--purple)", fontSize: 13 }}>← Go home</Link>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - var(--nav-height))" }}>
      <aside style={{ width: 200, borderRight: "1px solid var(--border)", padding: "24px 0", flexShrink: 0 }}>
        <nav style={{ display: "flex", flexDirection: "column", gap: 2, padding: "0 12px" }}>
          {[
            { href: "/admin", label: "Overview" },
            { href: "/admin/moderation", label: "Moderation" },
            { href: "/admin/users", label: "Users" },
            { href: "/admin/creators", label: "Creators" },
            { href: "/admin/content", label: "Content" },
            { href: "/admin/entitlements", label: "Entitlements" },
          ].map(({ href, label }) => (
            <Link key={href} href={href} style={{
              padding: "8px 12px", borderRadius: "var(--radius-sm)",
              fontSize: 13, fontWeight: 500, color: "var(--slate)",
              textDecoration: "none", transition: "all var(--fast)",
            }}>
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main style={{ flex: 1, padding: 32, overflow: "auto" }}>
        {children}
      </main>
    </div>
  );
}

