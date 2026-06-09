"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { PublicTopFanSummary } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function PublicTopFansSection({ creatorId }: { creatorId: string }) {
  const [fans, setFans] = useState<PublicTopFanSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get<PublicTopFanSummary[]>(`/api/creators/${encodeURIComponent(creatorId)}/fans/top`)
      .then(setFans)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [creatorId]);

  if (loading) return <div style={{ padding: "20px 0" }}><LoadingSpinner /></div>;
  if (fans.length === 0) return null;

  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, fontWeight: 750, color: "var(--ink)", margin: "0 0 4px", letterSpacing: "-.02em" }}>
          Top 8 Supporters
        </h2>
        <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
          These fans chose to be publicly listed as top contributors.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
        {fans.map((fan, i) => (
          <div
            key={`${fan.displayName}-${i}`}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              padding: "14px 12px",
              display: "flex",
              flexDirection: "column" as const,
              alignItems: "center",
              gap: 8,
              textAlign: "center" as const,
              position: "relative" as const,
            }}
          >
            <div style={{
              position: "absolute" as const,
              top: 8,
              left: 10,
              fontSize: 11,
              fontWeight: 700,
              color: i === 0 ? "var(--warning, #f59e0b)" : i === 1 ? "var(--muted)" : i === 2 ? "var(--muted)" : "var(--faint)",
            }}>
              {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
            </div>
            <div style={{ marginTop: 8 }}>
              <AvatarDisplay name={fan.displayName} avatarUrl={fan.avatarUrl} size={48} borderRadius="50%" />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.01em", lineHeight: 1.3 }}>
                {fan.displayName}
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--purple)", marginTop: 2 }}>
                {fan.score}pt
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

