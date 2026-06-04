"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import { setAuthState } from "@/lib/identity/auth";
import type { AuthResponse } from "@/lib/types/api";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post<AuthResponse>("/api/auth/register", { email, password });
      setAuthState(res.token, res.userId);
      router.push("/inbox");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "var(--space-3xl) auto", padding: "0 var(--space-lg)" }}>
      <h1 style={{ fontSize: "var(--font-2xl)", fontWeight: 700, marginBottom: "var(--space-xl)" }}>Create Account</h1>
      {error && <div style={{ padding: "var(--space-md)", background: "#fee2e2", borderRadius: "var(--radius-md)", color: "#dc2626", marginBottom: "var(--space-lg)", fontSize: "var(--font-base)" }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "var(--space-md)" }}>
          <label style={{ display: "block", fontSize: "var(--font-sm)", fontWeight: 600, marginBottom: "var(--space-xs)" }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: "100%", padding: "var(--space-sm)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-base)" }} />
        </div>
        <div style={{ marginBottom: "var(--space-xl)" }}>
          <label style={{ display: "block", fontSize: "var(--font-sm)", fontWeight: 600, marginBottom: "var(--space-xs)" }}>Password <span style={{ fontWeight: 400, color: "var(--color-text-faint)" }}>(min 8 chars)</span></label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} style={{ width: "100%", padding: "var(--space-sm)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: "var(--font-base)" }} />
        </div>
        <button type="submit" disabled={loading} style={{ width: "100%", padding: "var(--space-sm)", background: "var(--color-primary)", color: "#fff", border: "none", borderRadius: "var(--radius-md)", fontSize: "var(--font-base)", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer" }}>
          {loading ? "Creating account…" : "Create Account"}
        </button>
      </form>
      <p style={{ marginTop: "var(--space-lg)", fontSize: "var(--font-sm)", color: "var(--color-text-muted)", textAlign: "center" }}>
        Already have an account? <Link href="/login" style={{ color: "var(--color-primary)" }}>Sign in</Link>
      </p>
    </div>
  );
}

