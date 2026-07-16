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
      setAuthState(res.userId, res.creatorId, res.role);
      router.push("/home");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "calc(100vh - var(--nav-height))", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center" as const, marginBottom: 32 }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: "var(--purple)", letterSpacing: "-.05em", marginBottom: 8 }}>Whisper</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>Create Account</h1>
          <p style={{ fontSize: 14, color: "var(--muted)" }}>Join the conversation. Share what matters.</p>
        </div>
        {error && (
          <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 14, marginBottom: 20 }}>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="card-surface" style={{ padding: "28px 24px", display: "flex", flexDirection: "column" as const, gap: 16 }}>
          <div>
            <label className="field-label">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="field-input" placeholder="you@example.com" />
          </div>
          <div>
            <label className="field-label">
              Password <span style={{ fontWeight: 400, color: "var(--faint)" }}>(min 8 chars)</span>
            </label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="field-input" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary btn-full" style={{ marginTop: 4 }}>
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>
        <p style={{ marginTop: 20, fontSize: 14, color: "var(--muted)", textAlign: "center" as const }}>
          Already have an account? <Link href="/login" style={{ color: "var(--purple)", fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}



