"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, LockKeyhole, RefreshCw, Send } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { LiveSessionResponse, LiveWhisperResponse } from "@/lib/types/api";

interface StoredReceipt {
  id: string;
  receiptToken: string;
}

const receiptKey = (sessionId: string) => `whisper_live_questions_${sessionId}`;

function readReceipts(sessionId: string): StoredReceipt[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(receiptKey(sessionId)) ?? "[]") as StoredReceipt[];
    return parsed.filter((item) => item.id && item.receiptToken).slice(-20);
  } catch {
    return [];
  }
}

function saveReceipt(sessionId: string, receipt: StoredReceipt) {
  const receipts = readReceipts(sessionId).filter((item) => item.id !== receipt.id);
  localStorage.setItem(receiptKey(sessionId), JSON.stringify([...receipts, receipt].slice(-20)));
}

export default function LiveQuestionComposer({ session, creatorName }: { session: LiveSessionResponse; creatorName: string }) {
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [publicAnswerConsent, setPublicAnswerConsent] = useState(false);
  const [clipConsent, setClipConsent] = useState(false);
  const [questions, setQuestions] = useState<LiveWhisperResponse[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const refreshStatuses = useCallback(async () => {
    const receipts = readReceipts(session.id);
    const results = await Promise.allSettled(receipts.map((receipt) => apiClient.get<LiveWhisperResponse>(
      `/api/live/${session.id}/questions/${receipt.id}/status`,
      { headers: { "X-Live-Question-Receipt": receipt.receiptToken } },
    )));
    const fulfilled = results.filter((result): result is PromiseFulfilledResult<LiveWhisperResponse> => result.status === "fulfilled").map((result) => result.value);
    setQuestions(fulfilled.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)));
    if (receipts.length > 0 && fulfilled.length === 0) setError("Your question statuses could not be refreshed. Try again.");
  }, [session.id]);

  useEffect(() => {
    void refreshStatuses();
    const poll = window.setInterval(() => void refreshStatuses(), 5000);
    return () => window.clearInterval(poll);
  }, [refreshStatuses]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const question = await apiClient.post<LiveWhisperResponse>(`/api/live/${session.id}/whispers`, {
        message: message.trim(),
        anonymous,
        publicAnswerConsent,
        clipConsent,
      });
      if (!question.receiptToken) throw new Error("Whisper did not return a private question receipt.");
      saveReceipt(session.id, { id: question.id, receiptToken: question.receiptToken });
      setQuestions((current) => [{ ...question, receiptToken: null }, ...current]);
      setMessage("");
      setPublicAnswerConsent(false);
      setClipConsent(false);
    } catch (caught) {
      setError(caught instanceof ApiError || caught instanceof Error ? caught.message : "Your question could not be sent. Try again.");
    } finally {
      setSending(false);
    }
  };

  return <section className="live-question-area">
    <div className="privacy-notice"><LockKeyhole /><span><strong>Who can see this?</strong> {creatorName} and authorized moderators see it privately. If selected, viewers may see the question without your identity.</span></div>
    <form onSubmit={submit} className="card-surface live-question-form">
      <label className="field-label" htmlFor="live-question">Ask a private live question</label>
      <textarea id="live-question" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask something privately…" className="field-textarea" rows={4} maxLength={2000} required />
      {session.anonymousQuestionsAllowed && <label className="consent-row"><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} /><span><strong>Send anonymously</strong><small>Your identity is discarded and {creatorName} cannot respond privately.</small></span></label>}
      <label className="consent-row"><input type="checkbox" checked={publicAnswerConsent} onChange={(event) => setPublicAnswerConsent(event.target.checked)} /><span><strong>Allow a Public Answer</strong><small>{creatorName} may answer this publicly without showing your identity.</small></span></label>
      <label className="consent-row"><input type="checkbox" checked={clipConsent} onChange={(event) => setClipConsent(event.target.checked)} /><span><strong>Allow this question in a clip</strong><small>A clip may include the question but never your identity.</small></span></label>
      <dl className="live-question-disclosure"><div><dt>Will my identity appear?</dt><dd>Never publicly</dd></div><div><dt>Can the creator respond privately?</dt><dd>{anonymous ? "No" : "Yes"}</dd></div><div><dt>Slow mode</dt><dd>{session.questionSlowModeSeconds > 0 ? `${session.questionSlowModeSeconds} seconds` : "Off"}</dd></div></dl>
      <div className="live-question-submit"><span>{message.length}/2000</span><button type="submit" disabled={sending || !message.trim()} className="btn btn-primary">{sending ? <><RefreshCw className="spin" /> Sending</> : <><Send /> Send privately</>}</button></div>
      {error && <div className="live-form-error" role="alert">{error}<button type="button" className="btn btn-ghost btn-sm" onClick={() => void refreshStatuses()}>Retry</button></div>}
    </form>
    {questions.length > 0 && <section className="live-question-statuses" aria-labelledby="question-status-heading"><header><div><span className="eyebrow">Just for You</span><h2 id="question-status-heading">Your questions</h2></div><button type="button" className="btn btn-ghost btn-sm" onClick={() => void refreshStatuses()}><RefreshCw /> Refresh</button></header>{questions.map((question) => <article key={question.id} className="card"><div><Check /><span><strong>{question.status.toLowerCase().replaceAll("_", " ")}</strong><time>{new Date(question.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></span></div><p>{question.message}</p><small>{question.anonymous ? "Anonymous · no private response" : question.privateResponseSent ? "Private response delivered to your inbox" : "Return identity available"} · Public Answer {question.publicAnswerConsent ? "allowed" : "not allowed"} · Clip {question.clipConsent ? "allowed" : "not allowed"}</small></article>)}</section>}
  </section>;
}
