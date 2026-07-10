import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DemoLandingLinks from "@/components/DemoLandingLinks";

const HOW_IT_WORKS = [
  { step: "01", icon: "🔒", title: "Ask privately", body: "Fans send a private Whisper. Only the creator sees it — not the public, not other fans." },
  { step: "02", icon: "✦", title: "Creator curates", body: "Creators read, react, and decide. They control what gets a response and what stays private." },
  { step: "03", icon: "✂", title: "Public answer, hidden identity", body: "Creators stitch a public answer from the private prompt. Fan identity is never shown." },
];

const PRIVACY_PROMISES = [
  "No public comments",
  "No fan-to-fan visibility",
  "Public answers never reveal who asked",
];

export default async function RootPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("whisper_token")?.value;
  if (token) {
    redirect("/home");
  }

  return (
    <div>
      <section style={{ background: "var(--hero-gradient)", padding: "96px 24px 80px", textAlign: "center", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(124,58,237,.1)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-pill)", padding: "5px 16px", fontSize: 12, fontWeight: 700, color: "var(--purple)", marginBottom: 32, letterSpacing: ".03em", textTransform: "uppercase" as const }}>
            🔒 Private-first creator platform
          </div>

          <h1 style={{ fontSize: "clamp(44px, 7vw, 80px)", fontWeight: 850, color: "var(--ink)", lineHeight: .96, letterSpacing: "-.04em", marginBottom: 28 }}>
            Ask privately.<br />
            <span style={{ color: "var(--purple)" }}>Get answered publicly.</span>
          </h1>

          <p style={{ fontSize: 18, color: "var(--slate)", lineHeight: 1.65, maxWidth: 480, margin: "0 auto 40px" }}>
            Whisper lets fans send private prompts to creators. Creators decide what becomes public — without revealing who asked.
          </p>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" as const, marginBottom: 32 }}>
            <Link href="/inbox" className="btn btn-primary btn-lg">My Inbox</Link>
            <Link href="/creator/inbox" className="btn btn-secondary btn-lg">Creator Studio</Link>
          </div>

          <DemoLandingLinks />

          <div style={{ marginTop: 64, display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" as const, alignItems: "center" }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderLeft: "3px solid var(--purple)", borderRadius: "var(--radius)", padding: "16px 20px", textAlign: "left" as const, maxWidth: 200, boxShadow: "var(--shadow-card)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", textTransform: "uppercase" as const, letterSpacing: ".08em", marginBottom: 8 }}>Private Whisper</div>
              <p style={{ fontSize: 13, color: "var(--slate)", lineHeight: 1.5 }}>What guitar would you recommend for beginners?</p>
              <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint)" }}>🔒 Only creator sees this</div>
            </div>
            <span style={{ color: "var(--glow-violet)", fontSize: 22, fontWeight: 700 }}>→</span>
            <div style={{ background: "var(--signal-gradient)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "16px 20px", textAlign: "left" as const, maxWidth: 200, boxShadow: "var(--shadow-card)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", textTransform: "uppercase" as const, letterSpacing: ".08em", marginBottom: 8 }}>Public Answer</div>
              <p style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.5 }}>Start with a Squier Strat. Forgiving, affordable, holds tuning well.</p>
              <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint)" }}>🎭 Fan identity not shown</div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: "80px 24px", maxWidth: "var(--content-wide)", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <h2 style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 10 }}>How Whisper works</h2>
          <p style={{ fontSize: 16, color: "var(--muted)" }}>The private-to-public loop</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
          {HOW_IT_WORKS.map((s) => (
            <div key={s.step} className="card" style={{ padding: "28px 24px" }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "var(--glow-violet)", letterSpacing: ".1em", marginBottom: 12 }}>{s.step}</div>
              <div style={{ fontSize: 28, marginBottom: 16 }}>{s.icon}</div>
              <h3 style={{ fontSize: 17, fontWeight: 750, color: "var(--ink)", marginBottom: 10, letterSpacing: "-.01em" }}>{s.title}</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6, margin: 0 }}>{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: "80px 24px", background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: "var(--content-wide)", margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, alignItems: "center" }}>
            <div>
              <div className="label-micro" style={{ marginBottom: 12 }}>From a private Whisper</div>
              <blockquote style={{ fontSize: 18, color: "var(--slate)", fontStyle: "italic", paddingLeft: 20, borderLeft: "3px solid var(--border-strong)", marginBottom: 20, lineHeight: 1.65 }}>
                What guitar would you recommend for beginners?
              </blockquote>
              <p style={{ fontSize: 20, color: "var(--ink)", lineHeight: 1.65, fontWeight: 400, marginBottom: 10 }}>
                Start with a Squier Strat or an Epiphone Les Paul. Both are forgiving, affordable, and hold their tuning well.
              </p>
              <p style={{ fontSize: 12, color: "var(--faint)" }}>— Alex Rivera · Fan identity not shown</p>
            </div>
            <div className="card" style={{ padding: "24px", background: "var(--private-gradient)" }}>
              <div className="label-micro" style={{ marginBottom: 12 }}>Featured Creator</div>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                <div style={{ width: 52, height: 52, borderRadius: "var(--radius-sm)", background: "var(--cta-gradient)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 900, color: "#fff", flexShrink: 0 }}>
                  AR
                </div>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.02em" }}>Alex Rivera</div>
                  <span className="chip chip-replied" style={{ marginTop: 4, display: "inline-flex" }}>Accepting replies</span>
                </div>
              </div>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.55, marginBottom: 16 }}>
                Musician, producer, and guitar nerd. Ask me anything privately.
              </p>
              <DemoLandingLinks />
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: "80px 24px", background: "var(--private-gradient)", textAlign: "center" as const }}>
        <div style={{ maxWidth: 520, margin: "0 auto" }}>
          <div style={{ fontSize: 40, marginBottom: 20 }}>🎭</div>
          <h2 style={{ fontSize: "clamp(22px,3vw,30px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 24 }}>Privacy promise</h2>
          <div style={{ display: "flex", flexDirection: "column" as const, gap: 12, marginBottom: 36, textAlign: "left" as const, maxWidth: 360, margin: "0 auto 36px" }}>
            {PRIVACY_PROMISES.map((p) => (
              <div key={p} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 15, color: "var(--ink-soft)" }}>
                <span style={{ color: "var(--success)", fontWeight: 800, flexShrink: 0 }}>✓</span>
                {p}
              </div>
            ))}
          </div>
          <Link href="/inbox" className="btn btn-primary">Start whispering</Link>
        </div>
      </section>
    </div>
  );
}
