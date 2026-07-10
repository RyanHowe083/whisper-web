"use client";

import { useEffect, useState, useCallback } from "react";
import type { DirectMessageResponse } from "@/lib/types/api";
import { apiClient } from "@/lib/api/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";

export default function CreatorInboxPage() {
  const [dms, setDms] = useState<DirectMessageResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<DirectMessageResponse[]>("/api/messages/inbox");
      setDms(data);
    } catch {
      setDms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDms(); }, [fetchDms]);

  if (loading) return <LoadingSpinner />;

  const unread = dms.filter((d) => !d.read).length;

  return (
    <div className="studio-page">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28, flexWrap: "wrap" as const }}>
        <h1 style={{ fontSize: "clamp(22px,3vw,30px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", margin: 0 }}>Messages</h1>
        {unread > 0 && <span className="chip chip-new">{unread} new</span>}
      </div>
      <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 24 }}>
        Direct messages from your audience. Private post replies appear on each post's thread — go to <strong>My Posts</strong> to read and respond.
      </p>

      {dms.length === 0 ? (
        <EmptyState message="No messages yet." sub="When someone sends you a direct message it will appear here." icon="✉️" />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {dms.map((dm) => (
            <div key={dm.id} className="card" style={{ padding: "18px 22px", borderLeft: !dm.read ? "3px solid var(--purple)" : "3px solid transparent" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "var(--radius-sm)", background: "var(--cta-gradient)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
                    {(dm.senderDisplayName ?? "?")[0].toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{dm.senderDisplayName ?? "User"}</div>
                    {!dm.read && <span className="chip chip-new" style={{ fontSize: 10, marginTop: 2 }}>New</span>}
                  </div>
                </div>
                <TimeDisplay iso={dm.createdAt} />
              </div>
              <p style={{ fontSize: 14, color: "var(--slate)", margin: 0, lineHeight: 1.6 }}>{dm.message}</p>
              <div style={{ marginTop: 10, fontSize: 11, color: "var(--faint)" }}>🔒 Private direct message</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
