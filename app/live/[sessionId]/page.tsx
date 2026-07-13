"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import type { LiveSessionResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import StreamViewer from "@/components/live/StreamViewer";
import AppHeader from "@/components/AppHeader";
import { Check, ExternalLink, LockKeyhole, Radio } from "lucide-react";

export default function FanLiveSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<LiveSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<LiveSessionResponse>(`/api/live/${sessionId}`)
      .then(setSession)
      .catch(() => setError("Live session not found."))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setSendError(null);
    try {
      await apiClient.post(`/api/live/${sessionId}/whispers`, { message: message.trim() });
      setSent(true);
      setMessage("");
    } catch (err) {
      setSendError(err instanceof ApiError ? err.message : "Failed to send. Try again.");
    } finally {
      setSending(false);
    }
  };

  if (loading) return <><AppHeader /><div className="page-wrap"><LoadingSpinner /></div></>;

  if (error || !session) {
    return (
      <><AppHeader /><div className="page-wrap" style={{ textAlign: "center" as const, paddingTop: 80 }}>
        <Radio style={{ width: 40, height: 40, color: "var(--purple)", marginBottom: 16 }} />
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--ink)", marginBottom: 8 }}>Session not found</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>This live session may have ended or doesn&apos;t exist.</p>
      </div></>
    );
  }

  const isLive = session.status === "LIVE";
  const isEnded = session.status === "ENDED";

  return (
    <><AppHeader /><main className="page-wrap live-viewer-page" style={{ maxWidth: 900 }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          {isLive && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--success)", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-pill)", padding: "3px 12px" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
              LIVE
            </span>
          )}
          {isEnded && <span style={{ fontSize: 12, fontWeight: 600, color: "var(--faint)", background: "var(--canvas)", borderRadius: "var(--radius-pill)", padding: "3px 12px", border: "1px solid var(--border)" }}>Ended</span>}
          {session.status === "SCHEDULED" && <span style={{ fontSize: 12, fontWeight: 600, color: "var(--warning)", background: "var(--warning-soft)", borderRadius: "var(--radius-pill)", padding: "3px 12px", border: "1px solid var(--warning-border)" }}>Upcoming</span>}
        </div>
        <h1 style={{ fontSize: "clamp(22px,4vw,32px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 8 }}>{session.title}</h1>
        {session.description && <p style={{ fontSize: 15, color: "var(--slate)", lineHeight: 1.6 }}>{session.description}</p>}
      </div>

      {session.externalStreamUrl && (
        <div className="card" style={{ padding: "20px 24px", marginBottom: 28 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", marginBottom: 8, display: "flex", gap: 8, alignItems: "center" }}><ExternalLink /> Watch the stream</div>
          <a href={session.externalStreamUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
            Open External Stream ↗
          </a>
        </div>
      )}

      {isLive && !session.externalStreamUrl && (
        <div style={{ marginBottom: 28 }}>
          <StreamViewer sessionId={sessionId} />
        </div>
      )}

      {isLive && (
        <div>
          <div className="privacy-notice" style={{ marginBottom: 20 }}>
            Your live message is private. Only the creator sees it unless they feature an anonymous version.
          </div>

          {sent ? (
            <div style={{ padding: "20px 24px", background: "var(--success-soft)", border: "1px solid var(--success-border)", borderRadius: "var(--radius)", textAlign: "center" as const }}>
              <Check style={{ width: 28, height: 28, marginBottom: 8 }} />
              <div style={{ fontWeight: 700, color: "var(--success)", marginBottom: 6 }}>Private message sent</div>
              <p style={{ fontSize: 13, color: "var(--slate)", margin: "0 0 16px" }}>Only the creator can see it.</p>
              <button onClick={() => setSent(false)} className="btn btn-secondary btn-sm">Send another</button>
            </div>
          ) : (
            <form onSubmit={handleSend} className="card-surface" style={{ padding: "20px 24px" }}>
              <label className="field-label" style={{ marginBottom: 10 }}>Send a creator-only live message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask something privately…"
                className="field-textarea"
                rows={4}
                maxLength={2000}
                required
              />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                <span style={{ fontSize: 11, color: "var(--faint)" }}>{message.length}/2000</span>
                <button type="submit" disabled={sending || !message.trim()} className="btn btn-primary">
                  {sending ? "Sending…" : <><LockKeyhole /> Send privately</>}
                </button>
              </div>
              {sendError && <div style={{ marginTop: 10, fontSize: 13, color: "var(--danger)" }}>{sendError}</div>}
            </form>
          )}
        </div>
      )}

      {!isLive && (
        <div className="card" style={{ padding: "40px 28px", textAlign: "center" as const }}>
          <Radio style={{ width: 36, height: 36, color: "var(--purple)", marginBottom: 14 }} />
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>
            {isEnded ? "Session has ended" : "Session hasn't started yet"}
          </h3>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
            {isEnded ? "Thanks for joining! Check back for future live sessions." : "Come back when the creator goes live to send a creator-only message."}
          </p>
        </div>
      )}
    </main></>
  );
}

