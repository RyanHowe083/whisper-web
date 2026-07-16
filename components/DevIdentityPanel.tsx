"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  getDevIdentity,
  setDevUserId,
  setDevCreatorId,
  clearDevIdentity,
  enableDevIdentityMode,
  isDevIdentityModeEnabled,
} from "@/lib/identity/dev-identity";
import { clearAuthState } from "@/lib/identity/auth";
import type { DevIdentity } from "@/lib/identity/dev-identity";
import { apiClient, ApiError } from "@/lib/api/client";
import type { DemoContextResponse } from "@/lib/types/api";

function subscribeStorage(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

let cachedIdentity: DevIdentity = { userId: null, creatorId: null };

function getIdentitySnapshot(): DevIdentity {
  const next = getDevIdentity();
  if (
    next.userId !== cachedIdentity.userId ||
    next.creatorId !== cachedIdentity.creatorId
  ) {
    cachedIdentity = next;
  }
  return cachedIdentity;
}

function getServerIdentitySnapshot(): DevIdentity {
  return cachedIdentity;
}

function truncateId(id: string | null): string {
  if (!id) return "—";
  return id.slice(0, 8) + "…";
}

export default function DevIdentityPanel() {
  const identity = useSyncExternalStore(
    subscribeStorage,
    getIdentitySnapshot,
    getServerIdentitySnapshot
  );
  const [visible, setVisible] = useState(false);
  const [userId, setUserId] = useState(identity.userId ?? "");
  const [creatorId, setCreatorId] = useState(identity.creatorId ?? "");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoCtx, setDemoCtx] = useState<DemoContextResponse | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !isDevIdentityModeEnabled()) return;
    let active = true;
    const recover = async () => {
      const current = getDevIdentity();
      try {
        if (!current.userId) throw new ApiError(401, "IDENTITY_REQUIRED", "Authentication required");
        if (current.creatorId) await apiClient.get("/api/creator/profile");
        else await apiClient.get("/api/v1/feed?scope=following&limit=1");
      } catch (reason) {
        if (!(reason instanceof ApiError) || ![401, 403, 404].includes(reason.status)) return;
        const context = await apiClient.get<DemoContextResponse>("/api/dev/demo-context");
        if (!active) return;
        clearAuthState();
        setDevUserId(context.userId);
        setDevCreatorId(context.creatorId);
        setUserId(context.userId);
        setCreatorId(context.creatorId);
        setDemoCtx(context);
        window.dispatchEvent(new Event("storage"));
      }
    };
    void recover().catch(() => undefined);
    return () => { active = false; };
  }, []);

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const handleApply = () => {
    const nextUserId = userId.trim();
    const nextCreatorId = creatorId.trim();
    setLoadError(null);
    if (nextCreatorId && !nextUserId) {
      setLoadError("Add X-User-Id with X-Creator-Id so personalized pages can load.");
      return;
    }
    clearAuthState();
    setDevUserId(nextUserId);
    setDevCreatorId(nextCreatorId);
    if (nextUserId || nextCreatorId) enableDevIdentityMode();
    else clearDevIdentity();
    window.dispatchEvent(new Event("storage"));
  };

  const handleLoadDemo = async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const ctx = await apiClient.get<DemoContextResponse>("/api/dev/demo-context");
      clearAuthState();
      setDevUserId(ctx.userId);
      setDevCreatorId(ctx.creatorId);
      setUserId(ctx.userId);
      setCreatorId(ctx.creatorId);
      setDemoCtx(ctx);
      enableDevIdentityMode();
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError(err.message);
      } else {
        setLoadError("Backend unreachable. Is the dev server running?");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    clearDevIdentity();
    setUserId("");
    setCreatorId("");
    setDemoCtx(null);
    window.dispatchEvent(new Event("storage"));
  };

  const quickLinks = demoCtx
    ? [
        { label: "Member Inbox", href: demoCtx.fanInboxUrl },
        { label: "Creator Inbox", href: demoCtx.creatorInboxUrl },
        { label: "Creator Posts", href: demoCtx.creatorPostsUrl },
          { label: "Creator Public Answers", href: demoCtx.creatorStitchedUrl },
        { label: "Creator Profile", href: demoCtx.creatorProfileUrl },
        { label: "First Post", href: demoCtx.firstPostUrl },
      ]
    : [];

  return (
    <div style={{ position: "fixed", top: 8, right: 8, zIndex: 10000 }}>
      <button
        onClick={() => setVisible(!visible)}
        style={{
          background: "rgba(255,255,255,0.85)",
          border: "1px dashed var(--border-strong)",
          borderRadius: "var(--radius-pill)",
          padding: "3px 10px",
          fontSize: 10,
          fontWeight: 600,
          cursor: "pointer",
          letterSpacing: ".02em",
          color: "var(--faint)",
          backdropFilter: "blur(8px)",
          boxShadow: "none",
          opacity: 0.7,
        }}
      >
        🔧 Dev
      </button>

      {visible && (
        <div
          style={{
            marginTop: 6,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            padding: "16px",
            width: 280,
            boxShadow: "var(--shadow-hover)",
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 10, color: "var(--muted)", marginBottom: 12, textTransform: "uppercase" as const, letterSpacing: ".06em" }}>
            Dev — Identity Headers
          </div>

          <button
            onClick={handleLoadDemo}
            disabled={loading}
            style={{
              width: "100%",
              marginBottom: 12,
              background: "var(--cta-gradient)",
              color: "#fff",
              border: "none",
              borderRadius: "var(--radius-sm)",
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Loading…" : "⚡ Load Demo Identity"}
          </button>

          {loadError && (
            <div style={{ fontSize: 12, color: "var(--danger)", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)", padding: "8px 10px", marginBottom: 12 }}>
              {loadError}
            </div>
          )}

          {demoCtx && (
            <div style={{ background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-sm)", padding: "10px 12px", marginBottom: 12, fontSize: 12 }}>
              <div style={{ fontWeight: 700, color: "var(--success)", marginBottom: 6 }}>✓ Demo identity loaded</div>
              <div style={{ color: "var(--slate)", fontFamily: "monospace", marginBottom: 2 }}>User: {truncateId(demoCtx.userId)}</div>
              <div style={{ color: "var(--slate)", fontFamily: "monospace", marginBottom: 10 }}>Creator: {truncateId(demoCtx.creatorId)}</div>
              <div style={{ display: "flex", flexDirection: "column" as const, gap: 4 }}>
                {quickLinks.map((link) => (
                  <Link key={link.href} href={link.href} onClick={() => setVisible(false)} style={{ fontSize: 12, color: "var(--purple)", fontWeight: 500 }}>
                    → {link.label}
                  </Link>
                ))}
              </div>

              {demoCtx.namedFans && Object.keys(demoCtx.namedFans).length > 0 && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--success-border)" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".05em", marginBottom: 6 }}>
                    Switch to Fan Identity
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 4 }}>
                    {Object.entries(demoCtx.namedFans).map(([name, fanUserId]) => (
                      <button
                        key={fanUserId}
                        onClick={() => {
                          clearAuthState();
                          setDevUserId(fanUserId);
                          setDevCreatorId("");
                          setUserId(fanUserId);
                          setCreatorId("");
                          enableDevIdentityMode();
                          window.dispatchEvent(new Event("storage"));
                        }}
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: "var(--radius-pill)",
                          border: "1px solid var(--border)",
                          background: identity.userId === fanUserId ? "var(--purple)" : "var(--canvas)",
                          color: identity.userId === fanUserId ? "#fff" : "var(--slate)",
                          cursor: "pointer",
                          fontWeight: 600,
                          transition: "all var(--fast)",
                        }}
                      >
                        {name.split(" ")[0]}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        clearAuthState();
                        setDevUserId(demoCtx.userId);
                        setDevCreatorId(demoCtx.creatorId);
                        setUserId(demoCtx.userId);
                        setCreatorId(demoCtx.creatorId);
                        enableDevIdentityMode();
                        window.dispatchEvent(new Event("storage"));
                      }}
                      style={{
                        fontSize: 11,
                        padding: "3px 8px",
                        borderRadius: "var(--radius-pill)",
                        border: "1px solid var(--purple)",
                        background: identity.creatorId === demoCtx.creatorId ? "var(--purple)" : "transparent",
                        color: identity.creatorId === demoCtx.creatorId ? "#fff" : "var(--purple)",
                        cursor: "pointer",
                        fontWeight: 700,
                        transition: "all var(--fast)",
                      }}
                    >
                      ✦ Creator
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {identity.userId && !demoCtx && (
            <div style={{ marginBottom: 12, fontSize: 11, color: "var(--slate)", fontFamily: "monospace" }}>
              <div>User: {truncateId(identity.userId)}</div>
              <div>Creator: {truncateId(identity.creatorId)}</div>
            </div>
          )}

          <div style={{ marginBottom: 10 }}>
            <label style={{ display: "block", marginBottom: 4, fontWeight: 600, fontSize: 10, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".04em" }}>X-User-Id</label>
            <input type="text" value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="UUID" style={{ width: "100%", padding: "7px 10px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 12, fontFamily: "monospace", background: "var(--surface)" }} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", marginBottom: 4, fontWeight: 600, fontSize: 10, color: "var(--muted)", textTransform: "uppercase" as const, letterSpacing: ".04em" }}>X-Creator-Id</label>
            <input type="text" value={creatorId} onChange={(e) => setCreatorId(e.target.value)} placeholder="UUID" style={{ width: "100%", padding: "7px 10px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 12, fontFamily: "monospace", background: "var(--surface)" }} />
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={handleApply} style={{ flex: 1, background: "var(--cta-gradient)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", padding: "8px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>
              Apply
            </button>
            <button onClick={handleClear} style={{ flex: 1, background: "var(--canvas)", color: "var(--slate)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "8px 12px", cursor: "pointer", fontWeight: 600, fontSize: 12 }}>
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
