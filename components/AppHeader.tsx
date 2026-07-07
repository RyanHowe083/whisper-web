"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import { getAuthState, clearAuthState } from "@/lib/identity/auth";
import NotificationBell from "@/components/NotificationBell";
import type { DevIdentity } from "@/lib/identity/dev-identity";
import type { AuthState } from "@/lib/identity/auth";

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

const NULL_AUTH: AuthState = { token: null, userId: null, creatorId: null, role: null };
let cachedAuth: AuthState = NULL_AUTH;
function getAuthSnap(): AuthState {
  const n = getAuthState();
  if (n.token !== cachedAuth.token || n.userId !== cachedAuth.userId || n.creatorId !== cachedAuth.creatorId || n.role !== cachedAuth.role) {
    cachedAuth = n;
  }
  return cachedAuth;
}
function getAuthServerSnap(): AuthState { return NULL_AUTH; }

const NAV_LINK = (active: boolean) => ({
  fontSize: 14, fontWeight: active ? 700 : 500,
  color: active ? "var(--purple)" : "var(--slate)",
  padding: "6px 11px", borderRadius: "var(--radius-pill)",
  background: active ? "var(--soft-lavender)" : "transparent",
  transition: "all var(--fast)", textDecoration: "none", whiteSpace: "nowrap" as const,
});

export default function AppHeader() {
  const pathname = usePathname();
  const identity = useSyncExternalStore(subscribe, getSnap, getServerSnap);
  const auth = useSyncExternalStore(subscribe, getAuthSnap, getAuthServerSnap);

  const isStudio = pathname.startsWith("/creator");
  const isHost = pathname.startsWith("/host");
  const homeHref = identity.userId ? "/home" : "/";
  const isAuthenticated = !!(auth.token || identity.userId);
  const isCreatorUser = auth.role === "CREATOR" || !!identity.creatorId || !!auth.creatorId;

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

        {(isStudio || isHost) ? (
          <>
            <span style={{ width: 1, height: 16, background: "var(--border)", margin: "0 4px", flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".08em", flexShrink: 0 }}>
              {isHost ? "Host" : "Studio"}
            </span>
            <div style={{ flex: 1 }} />
            <Link href={homeHref} style={{ fontSize: 13, fontWeight: 500, color: "var(--slate)", textDecoration: "none", padding: "5px 10px", borderRadius: "var(--radius-pill)", transition: "all var(--fast)", flexShrink: 0 }}>
              ← Fan View
            </Link>
          </>
        ) : (
          <>
            <nav style={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
              <Link href={homeHref} style={NAV_LINK(pathname === "/" || pathname === "/home")}>Home</Link>
              <Link href="/inbox" style={NAV_LINK(pathname === "/inbox")}>My Inbox</Link>
              <Link href="/search" style={NAV_LINK(pathname.startsWith("/search"))}>Find Creators</Link>
            </nav>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <Link href={isCreatorUser ? "/creator" : "/onboarding/creator"} style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                fontSize: 13, fontWeight: 600, color: "var(--slate)",
                padding: "6px 14px", borderRadius: "var(--radius-pill)",
                border: "1.5px solid var(--border)", background: "var(--surface)",
                textDecoration: "none", transition: "all var(--fast)", flexShrink: 0,
                boxShadow: "var(--shadow-sm)",
              }}>
                {isCreatorUser ? "Creator Studio" : "Become a Creator"}
              </Link>
              {!isAuthenticated ? (
                <>
                  <Link href="/login" style={{ fontSize: 13, fontWeight: 600, color: "var(--slate)", padding: "6px 12px", borderRadius: "var(--radius-pill)", textDecoration: "none" }}>Sign In</Link>
                  <Link href="/register" className="btn btn-primary btn-sm" style={{ fontSize: 13 }}>Join</Link>
                </>
              ) : (
                <>
                  <NotificationBell />
                  <button onClick={() => { clearAuthState(); window.dispatchEvent(new Event("storage")); window.location.href = "/"; }}
                    style={{ fontSize: 13, fontWeight: 600, color: "var(--muted)", background: "none", border: "none", cursor: "pointer", padding: "6px 10px", borderRadius: "var(--radius-pill)" }}>
                    Sign Out
                  </button>
                </>
              )}
            </div>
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
