"use client";

import { useState } from "react";
import { apiClient } from "@/lib/api/client";
import ErrorBanner from "@/components/ErrorBanner";

export default function AdminEntitlementsPage() {
  const [userId, setUserId] = useState("");
  const [type, setType] = useState("CIRCLE_ACCESS");
  const [resourceId, setResourceId] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const grant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      await apiClient.post("/api/admin/entitlements", {
        userId,
        type,
        resourceId: resourceId || undefined,
        expiresAt: expiresAt || undefined,
      });
      setSuccess(true);
      setUserId("");
      setResourceId("");
      setExpiresAt("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to grant entitlement");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24 }}>Grant Entitlement</h1>
      {error && <ErrorBanner message={error} />}
      {success && <div style={{ padding: 12, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, marginBottom: 16, fontSize: 13, color: "#15803d" }}>Entitlement granted successfully.</div>}
      <form onSubmit={grant} style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 400 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 600 }}>
          User ID
          <input value={userId} onChange={(e) => setUserId(e.target.value)} required
            style={{ padding: "8px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13 }} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 600 }}>
          Type
          <input value={type} onChange={(e) => setType(e.target.value)} required
            style={{ padding: "8px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13 }} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 600 }}>
          Resource ID (optional)
          <input value={resourceId} onChange={(e) => setResourceId(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13 }} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 600 }}>
          Expires At (optional ISO date)
          <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13 }} />
        </label>
        <button type="submit" disabled={submitting}
          style={{ padding: "10px 24px", background: "var(--purple)", color: "#fff", border: "none", borderRadius: "var(--radius-pill)", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
          {submitting ? "Granting…" : "Grant Entitlement"}
        </button>
      </form>
    </div>
  );
}

