"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const NAV_ITEMS = [
  { href: "/host", icon: "📊", label: "Dashboard" },
  { href: "/host/clips", icon: "🎬", label: "My Clips" },
  { href: "/host/assignments", icon: "📋", label: "Assignments" },
];

export default function HostLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="studio-layout">
      <aside className="studio-sidebar">
        <div style={{ padding: "20px 16px 14px" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".1em", marginBottom: 4 }}>Host Studio</div>
          <div style={{ fontSize: 13, color: "var(--faint)" }}>Clip & host tools</div>
        </div>
        <div style={{ height: 1, background: "var(--border)", margin: "0 16px" }} />
        <nav style={{ padding: "12px 0", flex: 1 }}>
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href} className={`sidebar-link${active ? " active" : ""}`}>
                <span className="sidebar-icon">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div style={{ height: 1, background: "var(--border)", margin: "0 16px" }} />
        <div style={{ padding: "12px 16px" }}>
          <div style={{ fontSize: 11, color: "var(--faint)", lineHeight: 1.5 }}>
            🎬 Always show creator attribution on every clip.
          </div>
        </div>
      </aside>
      <div className="studio-content">{children}</div>
    </div>
  );
}

