"use client";

import { useEffect, useState, useCallback } from "react";
import type { DirectMessageResponse } from "@/lib/types/api";
import { apiClient } from "@/lib/api/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";

export default function MessagesPage() {
  const [dms, setDms] = useState<DirectMessageResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<DirectMessageResponse[]>("/api/messages/sent");
      setDms(data);
    } catch {
      setDms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDms(); }, [fetchDms]);

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: "var(--content-wide)", margin: "0 auto", padding: "40px 24px" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>Messages</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>Direct messages you have sent. Private replies to posts appear on each post's thread.</p>
      </div>

      {dms.length === 0 ? (
        <EmptyState message="No messages yet." sub="Visit someone's profile and send them a direct message." icon="✉️" />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {dms.map((dm) => (
            <div key={dm.id} className="card" style={{ padding: "16px 20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>Direct message</div>
                <TimeDisplay iso={dm.createdAt} />
              </div>
              <p style={{ fontSize: 14, color: "var(--slate)", margin: 0, lineHeight: 1.55 }}>{dm.message}</p>
              <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint)" }}>🔒 Private — only the recipient can see this.</div>
            </div>
          ))}
        </div>
      )}

      <p style={{ marginTop: 40, fontSize: 12, color: "var(--faint)", textAlign: "center" as const }}>
        🔒 Messages are private. Post replies live on each post's thread, not here.
      </p>
    </div>
  );
}
