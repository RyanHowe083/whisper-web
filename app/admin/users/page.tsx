"use client";

import { useEffect, useState, useCallback } from "react";
import { apiClient } from "@/lib/api/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

interface UserSummary {
  id: string;
  email: string;
  role: string;
  suspended: boolean;
  emailVerified: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = query ? `?q=${encodeURIComponent(query)}` : "";
      const data = await apiClient.get<UserSummary[]>(`/api/admin/users${params}`);
      setUsers(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(q);
  };

  const toggleSuspend = async (user: UserSummary) => {
    setActing(user.id);
    try {
      if (user.suspended) {
        await apiClient.delete(`/api/admin/users/${user.id}/suspend`);
      } else {
        await apiClient.post(`/api/admin/users/${user.id}/suspend`, {});
      }
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, suspended: !u.suspended } : u));
    } catch {
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>Users</h1>
      <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by email…"
          style={{ flex: 1, padding: "8px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13 }}
        />
        <button type="submit" style={{ padding: "8px 16px", background: "var(--purple)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
          Search
        </button>
      </form>
      {error && <ErrorBanner message={error} onRetry={() => load(q)} />}
      {loading && <LoadingSpinner />}
      {!loading && users.length === 0 && <EmptyState icon="profile" message="No users found" />}
      {!loading && users.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid var(--border)" }}>
                {["Email", "Role", "Status", "Verified", "Joined", "Actions"].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontWeight: 700, color: "var(--slate)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "8px 12px", color: "var(--ink)" }}>{u.email}</td>
                  <td style={{ padding: "8px 12px" }}>
                    <span style={{ fontSize: 11, fontWeight: 700, background: "var(--soft-lavender)", color: "var(--purple)", padding: "2px 8px", borderRadius: "var(--radius-pill)" }}>{u.role}</span>
                  </td>
                  <td style={{ padding: "8px 12px" }}>
                    {u.suspended
                      ? <span style={{ fontSize: 11, fontWeight: 700, background: "#fee2e2", color: "#dc2626", padding: "2px 8px", borderRadius: "var(--radius-pill)" }}>Suspended</span>
                      : <span style={{ fontSize: 11, fontWeight: 700, background: "#dcfce7", color: "#16a34a", padding: "2px 8px", borderRadius: "var(--radius-pill)" }}>Active</span>}
                  </td>
                  <td style={{ padding: "8px 12px", color: u.emailVerified ? "var(--ink)" : "var(--muted)" }}>{u.emailVerified ? "✓" : "—"}</td>
                  <td style={{ padding: "8px 12px", color: "var(--muted)" }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: "8px 12px" }}>
                    <button
                      onClick={() => toggleSuspend(u)}
                      disabled={acting === u.id}
                      style={{
                        fontSize: 12, fontWeight: 600, padding: "4px 12px",
                        border: "1px solid var(--border)", borderRadius: "var(--radius-pill)",
                        background: "transparent", cursor: "pointer",
                        color: u.suspended ? "#16a34a" : "#dc2626",
                      }}
                    >
                      {acting === u.id ? "…" : u.suspended ? "Unsuspend" : "Suspend"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
