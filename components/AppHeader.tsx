"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import { getAuthState, clearAuthState } from "@/lib/identity/auth";
import NotificationBell from "@/components/NotificationBell";
import Icon, { type IconName } from "@/components/Icon";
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

const navItems: { label: string; href: string; icon: IconName; match: (path: string) => boolean }[] = [
  { label: "Home", href: "/", icon: "home", match: (path) => path === "/" },
  { label: "Explore", href: "/?view=explore", icon: "explore", match: (path) => path.startsWith("/search") },
  { label: "Clips", href: "/?view=clips", icon: "clips", match: (path) => path.startsWith("/clips") },
  { label: "Inbox", href: "/?view=inbox", icon: "inbox", match: (path) => path === "/inbox" },
  { label: "Profile", href: "/?view=profile", icon: "profile", match: (path) => path.startsWith("/creator/view") || path.startsWith("/creator/profile") },
];

export default function AppHeader() {
  const pathname = usePathname();
  const identity = useSyncExternalStore(subscribe, getSnap, getServerSnap);
  const auth = useSyncExternalStore(subscribe, getAuthSnap, getAuthServerSnap);

  const isAuthenticated = !!(auth.token || identity.userId);
  const resolvedItems = navItems.map((item) => item.label === "Profile" && !isAuthenticated ? { ...item, href: "/login" } : item);

  return (
    <>
      <header className="app-header">
      <div className="app-header-inner">
        <Link href="/" className="brand" aria-label="Afterglow home">
          <span className="brand-mark" aria-hidden="true" />
          afterglow
        </Link>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {resolvedItems.map((item) => <Link key={item.label} href={item.href} className={`nav-link ${item.match(pathname) ? "active" : ""}`} aria-current={item.match(pathname) ? "page" : undefined}><Icon name={item.icon} width={17} height={17} />{item.label}</Link>)}
          </nav>
          <div className="header-actions">
            <Link href="/search" className="search-pill" aria-label="Search"><Icon name="search" width={17} height={17} /><span>Search</span></Link>
            {!isAuthenticated ? (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
                <Link href="/register" className="btn btn-primary btn-sm">Join</Link>
              </>
            ) : (
              <>
                <NotificationBell />
                <button onClick={() => { clearAuthState(); window.dispatchEvent(new Event("storage")); window.location.href = "/"; }}
                  className="btn btn-ghost btn-sm sign-out">
                  Sign Out
                </button>
              </>
            )}
          </div>
      </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {resolvedItems.map((item) => <Link key={item.label} href={item.href} className={`nav-link ${item.match(pathname) ? "active" : ""}`} aria-current={item.match(pathname) ? "page" : undefined}><Icon name={item.icon} width={20} height={20} />{item.label}</Link>)}
      </nav>
      {isAuthenticated && <Link href="/?compose=1" className="mobile-create" aria-label="Create a post"><Icon name="plus" width={24} height={24} /></Link>}
    </>
  );
}
