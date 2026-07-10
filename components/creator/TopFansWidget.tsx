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
        <div style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)", marginBottom: 2 }}>Top 8 Signal Score</div>
        <div style={{ fontSize: 11, color: "var(--faint)", marginBottom: 4 }}>Visible only to you. Public supporter display requires fan opt-in.</div>
        <div style={{ fontSize: 11, color: "var(--muted)", fontStyle: "italic" as const }}>
          Top 8 is based on creator-valued engagement, not message volume.
        </div>
      </div>

      {fans.length === 0 ? (
        <div style={{ padding: "24px 16px", textAlign: "center" as const, color: "var(--muted)", fontSize: 13 }}>
          No identified fans yet. Fans who enable identity sharing will appear here.
        </div>
      ) : (
        <div>
          {fans.map((fan, i) => {
            const chips: string[] = [];
            if (fan.whispersRecognized > 0) chips.push("Recognized");
            if (fan.stitchedWhispers > 0) chips.push("Stitched");
            if (fan.repliesReceived > 0) chips.push("Replied");
            if (fan.featuredLivePrompts > 0) chips.push("Featured live");
            return (
              <div key={fan.fanId} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderBottom: i < fans.length - 1 ? "1px solid var(--border)" : "none" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--faint)", width: 16, textAlign: "center" as const, flexShrink: 0 }}>{i + 1}</div>
                <AvatarDisplay name={fan.displayName} avatarUrl={fan.avatarUrl} size={32} borderRadius="var(--radius-sm)" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{fan.displayName}</div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" as const, alignItems: "center", marginTop: 2 }}>
                    {chips.map(chip => (
                      <span key={chip} style={{ background: "var(--soft-lavender)", color: "var(--purple)", borderRadius: 999, padding: "1px 6px", fontWeight: 600, fontSize: 9 }}>{chip}</span>
                    ))}
                    {chips.length === 0 && fan.whispersSent > 0 && (
                      <span style={{ fontSize: 10, color: "var(--faint)" }}>{fan.whispersSent} whispers</span>
                    )}
                  </div>
                </div>
                <div style={{ textAlign: "right" as const, flexShrink: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--purple)" }}>{fan.signalScore}pt</div>
                  {fan.rollingSignalScore30d > 0 && (
                    <div style={{ fontSize: 10, color: "var(--faint)" }}>30d: {fan.rollingSignalScore30d}</div>
                  )}
                </div>
              </div>
            );
          })}
          <div style={{ padding: "8px 16px", background: "var(--surface)", borderTop: "1px solid var(--border)" }}>
            <div style={{ fontSize: 10, color: "var(--faint)", textAlign: "center" as const }}>
              Spam, reports, blocked accounts, and repeated low-quality activity do not count.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
