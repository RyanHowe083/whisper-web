"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import Icon from "@/components/Icon";

const REPORT_REASONS = [
  "SPAM",
  "HARASSMENT",
  "INAPPROPRIATE_CONTENT",
  "IMPERSONATION",
  "PRIVACY_VIOLATION",
  "OTHER",
];

interface ModerationActionsProps {
  whisperId: string;
  fanIdentityId: string | null;
}

export default function ModerationActions({ whisperId, fanIdentityId }: ModerationActionsProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportDone, setReportDone] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [blockLoading, setBlockLoading] = useState(false);
  const [blockDone, setBlockDone] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const handleReport = async () => {
    setReportLoading(true);
    setReportError(null);
    try {
      await apiClient.post(`/api/creator/whispers/${whisperId}/report`, { reason });
      setReportDone(true);
      setReportOpen(false);
    } catch (err) {
      setReportError(err instanceof ApiError ? err.message : "Failed to report");
    } finally {
      setReportLoading(false);
    }
  };

  const handleBlock = async () => {
    setBlockLoading(true);
    setBlockError(null);
    try {
      await apiClient.post(`/api/creator/whispers/${whisperId}/block`, {});
      setBlockDone(true);
    } catch (err) {
      setBlockError(err instanceof ApiError ? err.message : "Failed to block");
    } finally {
      setBlockLoading(false);
    }
  };

  return (
    <div style={{ marginTop: "var(--space-xl)", paddingTop: "var(--space-lg)", borderTop: "1px solid var(--color-border-light)" }}>
      <div style={{ display: "flex", gap: "var(--space-md)" }}>
        {!reportDone ? (
          <button
            onClick={() => setReportOpen(!reportOpen)}
            style={{
              padding: "var(--space-xs) var(--space-md)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              background: "none",
              fontSize: "var(--font-sm)",
              color: "var(--color-text-muted)",
              cursor: "pointer",
            }}
          >
            <Icon name="report" width={16} height={16} /> Report
          </button>
        ) : (
          <span style={{ fontSize: "var(--font-sm)", color: "var(--color-success)" }}>Reported</span>
        )}

        {fanIdentityId && !blockDone ? (
          <button
            onClick={handleBlock}
            disabled={blockLoading}
            style={{
              padding: "var(--space-xs) var(--space-md)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              background: "none",
              fontSize: "var(--font-sm)",
              color: "var(--color-error, #dc2626)",
              cursor: blockLoading ? "not-allowed" : "pointer",
            }}
          >
            {blockLoading ? "Blocking…" : <><Icon name="block" width={16} height={16} /> Block</>}
          </button>
        ) : blockDone ? (
          <span style={{ fontSize: "var(--font-sm)", color: "var(--color-success)" }}>Blocked</span>
        ) : null}
      </div>

      {blockError && <div style={{ marginTop: "var(--space-sm)", fontSize: "var(--font-xs)", color: "var(--color-error, #dc2626)" }}>{blockError}</div>}

      {reportOpen && (
        <div style={{ marginTop: "var(--space-md)", padding: "var(--space-md)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", background: "var(--color-surface)" }}>
          <label style={{ display: "block", fontSize: "var(--font-xs)", fontWeight: 600, marginBottom: "var(--space-sm)", textTransform: "uppercase", color: "var(--color-text-muted)" }}>
            Reason
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ width: "100%", padding: "var(--space-sm)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)", fontSize: "var(--font-base)", marginBottom: "var(--space-md)" }}
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
            ))}
          </select>
          {reportError && <div style={{ fontSize: "var(--font-xs)", color: "var(--color-error, #dc2626)", marginBottom: "var(--space-sm)" }}>{reportError}</div>}
          <div style={{ display: "flex", gap: "var(--space-sm)" }}>
            <button
              onClick={handleReport}
              disabled={reportLoading}
              style={{ padding: "var(--space-xs) var(--space-lg)", background: "#dc2626", color: "#fff", border: "none", borderRadius: "var(--radius-md)", fontSize: "var(--font-sm)", fontWeight: 600, cursor: reportLoading ? "not-allowed" : "pointer" }}
            >
              {reportLoading ? "Reporting…" : "Submit Report"}
            </button>
            <button
              onClick={() => setReportOpen(false)}
              style={{ padding: "var(--space-xs) var(--space-lg)", background: "none", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-sm)", cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

