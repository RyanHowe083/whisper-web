"use client";

import { useState } from "react";
import Link from "next/link";
import type { FanInboxItemResponse } from "@/lib/types/api";
import StatusBadge from "@/components/StatusBadge";
import TimeDisplay from "@/components/TimeDisplay";

interface FanInboxItemProps {
  item: FanInboxItemResponse;
}

export default function FanInboxItem({ item }: FanInboxItemProps) {
  const [expanded, setExpanded] = useState(false);
  const preview =
    item.message.length > 100
      ? item.message.slice(0, 100) + "…"
      : item.message;

  return (
    <div
      style={{
        padding: "var(--space-lg)",
        borderBottom: "1px solid var(--color-border-light)",
        cursor: "pointer",
      }}
      onClick={() => setExpanded(!expanded)}
    >
      {item.creatorDisplayName && (
        <Link
          href={`/c/${encodeURIComponent(item.creatorId)}`}
          onClick={(e) => e.stopPropagation()}
          style={{
            display: "inline-block",
            fontSize: "var(--font-xs)",
            fontWeight: 600,
            color: "var(--color-primary)",
            textDecoration: "none",
            marginBottom: "var(--space-xs)",
          }}
        >
          {item.creatorDisplayName}
        </Link>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "var(--space-sm)",
        }}
      >
        <StatusBadge status={item.status} />
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-sm)",
        }}>
          <TimeDisplay iso={item.createdAt} />
          <span style={{
            fontSize: "var(--font-xs)",
            color: "var(--color-text-faint)",
          }}>{expanded ? "▲" : "▼"}</span>
        </div>
      </div>

      <p
        style={{
          fontSize: "var(--font-md)",
          color: "var(--color-text-secondary)",
          margin: 0,
          lineHeight: "var(--line-normal)",
          marginBottom: expanded ? "var(--space-md)" : 0,
        }}
      >
        {expanded ? item.message : preview}
      </p>

      {expanded && (
        <div style={{
          marginTop: "var(--space-md)",
        }}>
          {item.creatorReaction && (
            <div
              style={{
                fontSize: "var(--font-sm)",
                color: "var(--color-warn)",
                marginBottom: "var(--space-sm)",
                padding: "var(--space-sm) var(--space-md)",
                background: "var(--color-warn-light)",
                borderRadius: "var(--radius-md)",
              }}
            >
              ✦ Creator reacted: {item.creatorReaction}
              {item.reactedAt && <span style={{
                marginLeft: "var(--space-sm)",
                fontWeight: 400,
              }}><TimeDisplay iso={item.reactedAt} /></span>}
            </div>
          )}

          {item.replyMessage && (
            <div
              style={{
                padding: "var(--space-md)",
                background: "var(--color-success-light)",
                border: "1px solid var(--color-success-border)",
                borderRadius: "var(--radius-md)",
                marginBottom: "var(--space-sm)",
              }}
            >
              <div
                style={{
                  fontSize: "var(--font-xs)",
                  fontWeight: 600,
                  color: "var(--color-success)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "var(--space-xs)",
                }}
              >
                Creator Reply
              </div>
              <p
                style={{
                  fontSize: "var(--font-base)",
                  color: "var(--color-text)",
                  margin: 0,
                  lineHeight: "var(--line-normal)",
                }}
              >
                {item.replyMessage}
              </p>
              {item.repliedAt && <div style={{
                marginTop: "var(--space-sm)",
              }}><TimeDisplay iso={item.repliedAt} /></div>}
            </div>
          )}

          {item.stitchId && (
            <a
              href={`/c/${encodeURIComponent(item.creatorId)}/stitched`}
              onClick={(e) => e.stopPropagation()}
              style={{
                display: "inline-block",
                fontSize: "var(--font-sm)",
                color: "var(--color-primary)",
                fontWeight: 600,
                textDecoration: "none",
                padding: "var(--space-xs) var(--space-md)",
                background: "var(--color-primary-light)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              View Stitched Answer →
            </a>
          )}

          {!item.replyMessage && !item.stitchId && !item.creatorReaction && (
            <p style={{
              fontSize: "var(--font-sm)",
              color: "var(--color-text-faint)",
              margin: 0,
            }}>
              Waiting for creator response.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

