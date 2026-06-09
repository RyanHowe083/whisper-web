"use client";

import { useSyncExternalStore, useCallback, useState } from "react";
import { getDevIdentity, clearDevIdentity } from "@/lib/identity/dev-identity";
import type { DevIdentity } from "@/lib/identity/dev-identity";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

let cachedSnapshot: DevIdentity = { userId: null, creatorId: null };

function getSnapshot(): DevIdentity {
  const next = getDevIdentity();
  if (next.userId !== cachedSnapshot.userId || next.creatorId !== cachedSnapshot.creatorId) {
    cachedSnapshot = next;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): DevIdentity { return cachedSnapshot; }

function truncate(id: string | null) {
  if (!id) return null;
  return id.slice(0, 8);
}

export default function DevBanner() {
  const identity = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [collapsed, setCollapsed] = useState(false);

  const handleClear = useCallback(() => {
    clearDevIdentity();
    window.dispatchEvent(new Event("storage"));
  }, []);

  if (process.env.NODE_ENV !== "development") return null;
  if (!identity.userId && !identity.creatorId) return null;

  return (
    <div style={{ position: "fixed", bottom: 12, left: 12, zIndex: 9999, display: "flex", alignItems: "center", gap: 8, background: "rgba(255,251,235,0.96)", border: "1px solid #F59E0B", borderRadius: "var(--radius-pill)", padding: collapsed ? "5px 12px" : "5px 8px 5px 14px", fontSize: 12, boxShadow: "0 4px 16px rgba(0,0,0,.12)", backdropFilter: "blur(8px)" }}>
      <button onClick={() => setCollapsed(!collapsed)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, fontSize: 12, color: "#92400e", fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
        <span style={{ fontSize: 10 }}>🔶</span>
        {collapsed ? "dev" : "dev identity"}
      </button>
      {!collapsed && (
        <>
          <span style={{ color: "#a16207", fontFamily: "monospace", fontSize: 11 }}>
            {truncate(identity.userId) && `u:${truncate(identity.userId)}`}
            {truncate(identity.userId) && truncate(identity.creatorId) && " "}
            {truncate(identity.creatorId) && `c:${truncate(identity.creatorId)}`}
          </span>
          <button onClick={handleClear} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 4px", fontSize: 11, color: "#92400e", opacity: 0.6 }}>✕</button>
        </>
      )}
    </div>
  );
}
