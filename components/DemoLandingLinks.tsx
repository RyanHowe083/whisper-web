"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { DevIdentity } from "@/lib/identity/dev-identity";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

let cached: DevIdentity = { userId: null, creatorId: null };

function getSnapshot(): DevIdentity {
  const next = getDevIdentity();
  if (next.userId !== cached.userId || next.creatorId !== cached.creatorId) cached = next;
  return cached;
}

function getServerSnapshot(): DevIdentity { return cached; }

export default function DemoLandingLinks() {
  const identity = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (process.env.NODE_ENV !== "development") return null;
  if (!identity.creatorId) return null;

  return (
    <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" as const, marginTop: 8 }}>
      <Link href={`/c/${identity.creatorId}`} className="btn btn-primary btn-sm">
        Explore Demo Creator
      </Link>
    </div>
  );
}
