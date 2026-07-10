"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { TopFanSummary } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";

export default function CreatorFansPage() {
  const [fans, setFans] = useState<TopFanSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<TopFanSummary[]>("/api/creator/fans/top")
      .then(setFans)
      .catch(() => setError("Failed to load top fans."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="studio-page">
      <div style={{ marginBottom: 8 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>Top 8 Fans</h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
          Signal Score ranks fans by creator-valued engagement — reactions, replies, Stitches, featured live prompts. Message volume alone does not rank.
        </p>
      </div>

      <div style={{ padding: "10px 16px", background: "var(--soft-lavender)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius)", marginBottom: 28, fontSize: 13, color: "var(--purple)", fontWeight: 500 }}>
        🔒 These rankings are private to you. Public supporter display requires fan opt-in.
        <div style={{ marginTop: 4, fontSize: 12, fontWeight: 400, color: "var(--muted)" }}>
          Spam, reports, blocked accounts, and repeated low-quality activity do not count.
        </div>
      </div>

      {error && (
        <div style={{ padding: "14px 18px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>
          {error}
        </div>
      )}

      {!error && fans.length === 0 && (
        <div className="card" style={{ padding: "48px 28px", textAlign: "center" as const }}>
          <div style={{ fontSize: 36, marginBottom: 14 }}>⭐</div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>No identified fans yet</h3>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0, maxWidth: 360, marginLeft: "auto", marginRight: "auto" }}>
            Fans who share their identity when whispering will appear here, ranked by Signal Score.
          </p>
        </div>
      )}

      {fans.length > 0 && (
        <div className="card-surface" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: 14, fontWeight: 750, color: "var(--ink)" }}>Top {fans.length} by Signal Score</div>
            <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2 }}>Based on creator-valued engagement, not message volume</div>
          </div>
          {fans.map((fan, i) => {
            const chips: string[] = [];
            if (fan.whispersRecognized > 0) chips.push("Recognized");
            if (fan.stitchedWhispers > 0) chips.push("Stitched");
            if (fan.repliesReceived > 0) chips.push("Replied");
            if (fan.featuredLivePrompts > 0) chips.push("Featured live");
            return (
              <div
                key={fan.fanId}
                style={{
                  display: "flex", alignItems: "center", gap: 14,
                  padding: "16px 20px",
                  borderBottom: i < fans.length - 1 ? "1px solid var(--border)" : "none",
                  background: i === 0 ? "linear-gradient(90deg, rgba(124,58,237,.04) 0%, transparent 100%)" : undefined,
                }}
              >
                <div style={{
                  width: 28, textAlign: "center" as const, flexShrink: 0,
                  fontSize: i < 3 ? 18 : 13, fontWeight: 800,
                  color: i === 0 ? "#F59E0B" : i === 1 ? "#94A3B8" : i === 2 ? "#CD7F32" : "var(--faint)",
                }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                </div>
                <AvatarDisplay name={fan.displayName} avatarUrl={fan.avatarUrl} size={44} borderRadius="var(--radius-sm)" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.01em", marginBottom: 3 }}>{fan.displayName}</div>
                  <div style={{ display: "flex", gap: 6, fontSize: 11, color: "var(--muted)", flexWrap: "wrap" as const, alignItems: "center" }}>
                    {chips.map(chip => (
                      <span key={chip} style={{ background: "var(--soft-lavender)", color: "var(--purple)", borderRadius: 999, padding: "1px 7px", fontWeight: 600, fontSize: 10 }}>{chip}</span>
                    ))}
                    {fan.whispersSent > 0 && (
                      <span style={{ color: "var(--faint)" }}>{fan.whispersSent} whisper{fan.whispersSent !== 1 ? "s" : ""}</span>
                    )}
                    {fan.lastInteractionAt && (
                      <span style={{ color: "var(--faint)" }}>· <TimeDisplay iso={fan.lastInteractionAt} /></span>
                    )}
                  </div>
                </div>
                <div style={{ flexShrink: 0, textAlign: "right" as const }}>
                  <div style={{ fontSize: 20, fontWeight: 850, color: "var(--purple)", letterSpacing: "-.04em", lineHeight: 1 }}>{fan.signalScore}</div>
                  <div style={{ fontSize: 10, color: "var(--faint)", fontWeight: 600, textTransform: "uppercase" as const, letterSpacing: ".06em" }}>Signal</div>
                  {fan.rollingSignalScore30d > 0 && (
                    <div style={{ fontSize: 10, color: "var(--faint)" }}>30d: {fan.rollingSignalScore30d}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
