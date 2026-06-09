"use client";

import { useState } from "react";
import Link from "next/link";
import type { FanInboxItemResponse } from "@/lib/types/api";
import StatusBadge from "@/components/StatusBadge";
import TimeDisplay from "@/components/TimeDisplay";
import AvatarDisplay from "@/components/AvatarDisplay";

export default function FanInboxItem({ item }: { item: FanInboxItemResponse }) {
  const [expanded, setExpanded] = useState(false);
  const preview =
    item.message.length > 120
      ? item.message.slice(0, 120) + "…"
      : item.message;

  const hasResponse = item.creatorReaction || item.replyMessage || item.stitchId;

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="card-private"
      style={{ marginBottom: 12, cursor: "pointer", transition: "box-shadow var(--normal)" }}
    >
      <div style={{ padding: "18px 22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" as const, flex: 1 }}>
            {item.creatorDisplayName && (
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <AvatarDisplay
                  name={item.creatorDisplayName}
                  avatarUrl={item.creatorAvatarUrl}
                  size={22}
                  borderRadius="var(--radius-sm)"
                />
                <Link
                  href={`/c/${encodeURIComponent(item.creatorId)}`}
                  onClick={(e) => e.stopPropagation()}
                  style={{ fontSize: 13, fontWeight: 700, color: "var(--purple)", textDecoration: "none" }}
                >
                  {item.creatorDisplayName}
                </Link>
              </div>
            )}
            <StatusBadge status={item.status} />
            {hasResponse && !expanded && (
              <span style={{ fontSize: 11, color: "var(--success)", fontWeight: 600 }}>· Response available</span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <TimeDisplay iso={item.createdAt} />
            <span style={{ fontSize: 12, color: "var(--faint)", userSelect: "none" as const }}>{expanded ? "▲" : "▼"}</span>
          </div>
        </div>

        <p style={{ fontSize: 14, color: "var(--ink-soft)", margin: 0, lineHeight: 1.6, paddingLeft: 2 }}>
          {expanded ? item.message : preview}
        </p>

        {expanded && (
          <div style={{ marginTop: 18, display: "flex", flexDirection: "column" as const, gap: 10, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
            {item.creatorReaction && (
              <div style={{ padding: "10px 14px", background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: "var(--radius)", fontSize: 14, color: "var(--warning)", display: "flex", alignItems: "center", gap: 8 }}>
                <span>Creator reacted:</span>
                <span style={{ fontSize: 18 }}>{item.creatorReaction}</span>
              </div>
            )}
            {item.replyMessage && (
              <div style={{ padding: "14px 16px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius)" }}>
                <div className="label-micro" style={{ marginBottom: 8, color: "var(--success)" }}>Private Reply</div>
                <p style={{ fontSize: 14, color: "var(--ink)", margin: 0, lineHeight: 1.6 }}>
                  {item.replyMessage}
                </p>
                {item.repliedAt && <div style={{ marginTop: 8 }}><TimeDisplay iso={item.repliedAt} /></div>}
              </div>
            )}
            {item.stitchId && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "var(--soft-lavender)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius)" }}>
                <span style={{ fontSize: 14, color: "var(--deep-violet)" }}>✂ Stitched into a public answer</span>
                <Link
                  href={`/c/${encodeURIComponent(item.creatorId)}/stitched`}
                  onClick={(e) => e.stopPropagation()}
                  style={{ fontSize: 13, fontWeight: 600, color: "var(--purple)", marginLeft: "auto" }}
                >
                  View →
                </Link>
              </div>
            )}
            {!hasResponse && (
              <p style={{ fontSize: 13, color: "var(--faint)", margin: 0, fontStyle: "italic" }}>
                Waiting for creator response…
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
