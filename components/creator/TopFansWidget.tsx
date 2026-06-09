"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { TopFanSummary } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function TopFansWidget() {
  const [fans, setFans] = useState<TopFanSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get<TopFanSummary[]>("/api/creator/fans/top")
      .then(setFans)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 20, textAlign: "center" as const }}><LoadingSpinner /></div>;

  return (
    <div className="card-surface" style={{ overflow: "hidden" }}>
      <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)", marginBottom: 2 }}>Top 8 Fans</div>
        <div style={{ fontSize: 11, color: "var(--faint)" }}>Visible only to you. Public supporter display requires fan opt-in.</div>
      </div>

      {fans.length === 0 ? (
        <div style={{ padding: "24px 16px", textAlign: "center" as const, color: "var(--muted)", fontSize: 13 }}>
          No identified fans yet. Fans who enable identity sharing will appear here.
        </div>
      ) : (
        <div>
          {fans.map((fan, i) => (
            <div key={fan.fanId} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderBottom: i < fans.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--faint)", width: 16, textAlign: "center" as const, flexShrink: 0 }}>{i + 1}</div>
              <AvatarDisplay name={fan.displayName} avatarUrl={fan.avatarUrl} size={32} borderRadius="var(--radius-sm)" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{fan.displayName}</div>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>
                  {fan.whispersSent}w
                  {fan.repliesReceived > 0 && ` · ${fan.repliesReceived}r`}
                  {fan.stitchedWhispers > 0 && ` · ${fan.stitchedWhispers}s`}
                </div>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--purple)", flexShrink: 0 }}>{fan.score}pt</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

