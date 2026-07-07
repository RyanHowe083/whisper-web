"use client";

import { useRouter } from "next/navigation";

export default function OnboardingPage() {
  const router = useRouter();

  return (
    <div style={{ minHeight: "calc(100vh - var(--nav-height))", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ width: "100%", maxWidth: 480 }}>
        <div style={{ textAlign: "center" as const, marginBottom: 40 }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: "var(--purple)", letterSpacing: "-.05em", marginBottom: 8 }}>whisper</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 10 }}>Welcome! What brings you here?</h1>
          <p style={{ fontSize: 15, color: "var(--muted)" }}>Choose how you want to use Whisper.</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 16 }}>
          <button
            onClick={() => router.push("/onboarding/creator")}
            className="card-surface"
            style={{ padding: "28px 24px", textAlign: "left" as const, cursor: "pointer", border: "2px solid transparent", transition: "border-color .15s" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--purple)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "transparent")}
          >
            <div style={{ fontSize: 28, marginBottom: 10 }}>🎤</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "var(--ink)", marginBottom: 6 }}>I'm a Creator</div>
            <div style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.5 }}>
              Set up your creator profile and start receiving private Whispers from your audience.
            </div>
          </button>
          <button
            onClick={() => router.push("/home")}
            className="card-surface"
            style={{ padding: "28px 24px", textAlign: "left" as const, cursor: "pointer", border: "2px solid transparent", transition: "border-color .15s" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border-strong)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "transparent")}
          >
            <div style={{ fontSize: 28, marginBottom: 10 }}>💬</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "var(--ink)", marginBottom: 6 }}>I'm a Fan</div>
            <div style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.5 }}>
              Discover creators and send private Whispers. Your identity stays yours.
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

