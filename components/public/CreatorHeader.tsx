"use client";

import { useState, useCallback } from "react";
import type { CreatorProfileResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import { apiClient, ApiError } from "@/lib/api/client";

interface CreatorHeaderProps {
  creator: CreatorProfileResponse;
  creatorId: string;
  firstPostId?: string;
}

export default function CreatorHeader({
  creator,
  creatorId,
}: CreatorHeaderProps) {
  const [showDm, setShowDm] = useState(false);
  const [dmMessage, setDmMessage] = useState("");
  const [dmSending, setDmSending] = useState(false);
  const [dmSent, setDmSent] = useState(false);
  const [dmError, setDmError] = useState<string | null>(null);

  const handleSendDm = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmMessage.trim()) return;
    setDmSending(true);
    setDmError(null);
    try {
      await apiClient.post("/api/messages", {
        recipientCreatorId: creatorId,
        message: dmMessage.trim(),
      });
      setDmMessage("");
      setDmSent(true);
      setTimeout(() => { setDmSent(false); setShowDm(false); }, 2500);
    } catch (err) {
      setDmError(err instanceof ApiError ? err.message : "Failed to send message.");
    } finally {
      setDmSending(false);
    }
  }, [dmMessage, creatorId]);

  return (
    <div style={{ marginBottom: 40 }}>
      <div
        style={{
          height: 160,
          background: creator.coverImageUrl
            ? `url(${creator.coverImageUrl}) center/cover no-repeat`
            : "var(--hero-gradient)",
          borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
          border: "1px solid var(--border)",
          borderBottom: "none",
          position: "relative",
        }}
      />
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderTop: "none",
          borderRadius: "0 0 var(--radius-lg) var(--radius-lg)",
          padding: "0 28px 28px",
          boxShadow: "var(--shadow-card)",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 16,
            marginBottom: 20,
            position: "relative",
          }}
        >
          <div style={{ marginTop: -48, flexShrink: 0, position: "relative", zIndex: 1 }}>
            <AvatarDisplay
              name={creator.displayName}
              avatarUrl={creator.avatarUrl}
              size={96}
              borderRadius="var(--radius)"
              border="3px solid var(--surface)"
              shadow="var(--shadow-purple)"
            />
          </div>
          <div style={{ paddingBottom: 4, flex: 1 }}>
            {creator.whispersEnabled ? (
              <span
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  fontSize: 12, fontWeight: 700, color: "var(--success)",
                  background: "var(--success-soft)", border: "1px solid var(--success-border)",
                  borderRadius: "var(--radius-pill)", padding: "3px 12px",
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
                Accepting replies
              </span>
            ) : (
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--faint)", background: "var(--canvas)", borderRadius: "var(--radius-pill)", padding: "3px 12px", border: "1px solid var(--border)" }}>
                Not accepting whispers
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24, flexWrap: "wrap" as const }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1
              style={{
                fontSize: "clamp(22px,3vw,30px)",
                fontWeight: 800,
                color: "var(--ink)",
                margin: 0,
                marginBottom: creator.tagline ? 4 : 8,
                letterSpacing: "-.03em",
              }}
            >
              {creator.displayName}
            </h1>
            {creator.tagline && (
              <p
                style={{
                  fontSize: 13,
                  color: "var(--purple)",
                  fontWeight: 600,
                  margin: "0 0 8px",
                  letterSpacing: "-.01em",
                }}
              >
                {creator.tagline}
              </p>
            )}
            {creator.bio && (
              <p
                style={{
                  fontSize: 15,
                  color: "var(--slate)",
                  lineHeight: 1.6,
                  margin: 0,
                  maxWidth: 480,
                }}
              >
                {creator.bio}
              </p>
            )}
          </div>
          <button
            onClick={() => setShowDm((s) => !s)}
            className="btn btn-primary"
          >
            ✉ Message
          </button>
        </div>

        {showDm && (
          <div style={{ marginTop: 20, padding: "18px 20px", background: "var(--canvas)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
            {dmSent ? (
              <div style={{ fontSize: 14, color: "var(--success)", fontWeight: 600, textAlign: "center" as const, padding: "6px 0" }}>
                ✓ Message sent to {creator.displayName}.
              </div>
            ) : (
              <form onSubmit={handleSendDm} style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)" }}>Message {creator.displayName}</div>
                <textarea
                  value={dmMessage}
                  onChange={(e) => setDmMessage(e.target.value)}
                  placeholder={`Send a message to ${creator.displayName}…`}
                  className="field-textarea"
                  rows={3}
                  maxLength={2000}
                  style={{ resize: "none" as const, fontSize: 14 }}
                  autoFocus
                />
                {dmError && <div style={{ fontSize: 12, color: "var(--danger)" }}>{dmError}</div>}
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="submit" disabled={dmSending || !dmMessage.trim()} className="btn btn-primary btn-sm">
                    {dmSending ? "…" : "Send"}
                  </button>
                  <button type="button" onClick={() => setShowDm(false)} className="btn btn-ghost btn-sm">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
