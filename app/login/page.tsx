"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import { setAuthState } from "@/lib/identity/auth";
import type { AuthResponse } from "@/lib/types/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get("reason");
    if (reason === "session-expired") setNotice("Your session expired. Sign in again to go live.");
    if (reason === "session-required") setNotice("Sign in to use your creator tools and go live.");
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post<AuthResponse>("/api/auth/login", { email, password });
      setAuthState(res.userId, res.creatorId, res.role);
      const requestedReturn = new URLSearchParams(window.location.search).get("returnTo");
      const safeReturn = requestedReturn?.startsWith("/") && !requestedReturn.startsWith("//") ? requestedReturn : null;
      if (safeReturn && res.creatorId) {
        router.push(safeReturn);
        return;
      }
      if (res.creatorId) {
        router.push("/creator/inbox");
      } else {
        router.push("/home");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "calc(100vh - var(--nav-height))", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center" as const, marginBottom: 32 }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: "var(--purple)", letterSpacing: "-.05em", marginBottom: 8 }}>Whisper</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>Sign In</h1>
          <p style={{ fontSize: 14, color: "var(--muted)" }}>Welcome back.</p>
        </div>
        {error && (
          <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>
            {error}
          </div>
        )}
        {notice && !error && <div className="auth-notice" role="status">{notice}</div>}
        <form onSubmit={handleSubmit} className="card-surface" style={{ padding: "28px 24px", display: "flex", flexDirection: "column" as const, gap: 16 }}>
          <div>
            <label className="field-label" htmlFor="login-email">Email</label>
            <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="field-input" placeholder="you@example.com" />
          </div>
          <div>
            <label className="field-label" htmlFor="login-password">Password</label>
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="field-input" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary btn-full" style={{ marginTop: 4 }}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
        <p style={{ marginTop: 20, fontSize: 14, color: "var(--muted)", textAlign: "center" as const }}>
          No account? <Link href="/register" style={{ color: "var(--purple)", fontWeight: 600 }}>Register</Link>
        </p>
      </div>
    </div>
  );
}



