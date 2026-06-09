"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { DevIdentity } from "@/lib/identity/dev-identity";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}
let cachedId: DevIdentity = { userId: null, creatorId: null };
function getSnap(): DevIdentity {
  const n = getDevIdentity();
  if (n.userId !== cachedId.userId || n.creatorId !== cachedId.creatorId) cachedId = n;
  return cachedId;
}
function getServerSnap(): DevIdentity { return cachedId; }

export default function AppHeader() {
  const pathname = usePathname();
  const identity = useSyncExternalStore(subscribe, getSnap, getServerSnap);

  const isStudio = pathname.startsWith("/creator");
  const homeHref = identity.userId ? "/home" : "/";

  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 100, width: "100%", height: "var(--nav-height)",
      background: "rgba(251,250,255,0.96)", backdropFilter: "blur(16px)",
      WebkitBackdropFilter: "blur(16px)", borderBottom: "1px solid var(--border)",
    }}>
      <div style={{ maxWidth: "100%", margin: "0 auto", padding: "0 24px", height: "100%", display: "flex", alignItems: "center", gap: 8 }}>
        <Link href={homeHref} style={{ fontSize: 18, fontWeight: 900, color: "var(--purple)", letterSpacing: "-.05em", textDecoration: "none", flexShrink: 0 }}>
          whisper
        </Link>

        {isStudio ? (
          <>
            <span style={{ width: 1, height: 16, background: "var(--border)", margin: "0 4px", flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".08em", flexShrink: 0 }}>
              Studio
            </span>
            <div style={{ flex: 1 }} />
            <Link href={homeHref} style={{ fontSize: 13, fontWeight: 500, color: "var(--slate)", textDecoration: "none", padding: "5px 10px", borderRadius: "var(--radius-pill)", transition: "all var(--fast)", flexShrink: 0 }}>
              ← Fan View
            </Link>
          </>
        ) : (
          <>
            <nav style={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
              <Link href={homeHref} style={{
                fontSize: 14, fontWeight: pathname === "/" || pathname === "/home" ? 700 : 500,
                color: pathname === "/" || pathname === "/home" ? "var(--purple)" : "var(--slate)",
                padding: "6px 11px", borderRadius: "var(--radius-pill)",
                background: pathname === "/" || pathname === "/home" ? "var(--soft-lavender)" : "transparent",
                transition: "all var(--fast)", textDecoration: "none", whiteSpace: "nowrap" as const,
              }}>
                Home
              </Link>
              <Link href="/inbox" style={{
                fontSize: 14, fontWeight: pathname === "/inbox" ? 700 : 500,
                color: pathname === "/inbox" ? "var(--purple)" : "var(--slate)",
                padding: "6px 11px", borderRadius: "var(--radius-pill)",
                background: pathname === "/inbox" ? "var(--soft-lavender)" : "transparent",
                transition: "all var(--fast)", textDecoration: "none", whiteSpace: "nowrap" as const,
              }}>
                My Inbox
              </Link>
              <Link href="/search" style={{
                fontSize: 14, fontWeight: pathname === "/search" ? 700 : 500,
                color: pathname === "/search" ? "var(--purple)" : "var(--slate)",
                padding: "6px 11px", borderRadius: "var(--radius-pill)",
                background: pathname === "/search" ? "var(--soft-lavender)" : "transparent",
                transition: "all var(--fast)", textDecoration: "none", whiteSpace: "nowrap" as const,
              }}>
                Find Creators
              </Link>
            </nav>
            <Link href="/creator" style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              fontSize: 13, fontWeight: 600, color: "var(--slate)",
              padding: "6px 14px", borderRadius: "var(--radius-pill)",
              border: "1.5px solid var(--border)", background: "var(--surface)",
              textDecoration: "none", transition: "all var(--fast)", flexShrink: 0,
              boxShadow: "var(--shadow-sm)",
            }}>
              Creator Studio
            </Link>
          </>
        )}

        {process.env.NODE_ENV === "development" && (
          <Link href="/api-health" style={{ fontSize: 11, color: "var(--faint)", textDecoration: "none", padding: "3px 9px", border: "1px dashed var(--border-strong)", borderRadius: "var(--radius-pill)", flexShrink: 0, opacity: 0.5, marginLeft: 4 }}>
            api
          </Link>
        )}
      </div>
    </header>
  );
}
