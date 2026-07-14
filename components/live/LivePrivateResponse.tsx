"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, MessageSquareReply, Send, X } from "lucide-react";
import type { LiveWhisperResponse } from "@/lib/types/api";

export default function LivePrivateResponse({ question, onRespond }: { question: LiveWhisperResponse; onRespond: (question: LiveWhisperResponse, message: string, idempotencyKey: string) => Promise<void> }) {
  const idempotencyKey = useRef(crypto.randomUUID());
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await onRespond(question, message.trim(), idempotencyKey.current);
      setOpen(false);
      setMessage("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The private response could not be sent.");
    } finally {
      setSending(false);
    }
  };

  if (question.privateResponseSent) return <div className="live-private-response-sent" role="status"><Check /> Private response delivered{question.privateResponseSentAt ? <time dateTime={question.privateResponseSentAt}> at {new Date(question.privateResponseSentAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time> : null}</div>;
  if (!question.canRespondPrivately || question.moderationState === "REMOVED") return null;
  if (!open) return <button type="button" className="live-private-response-open" onClick={() => setOpen(true)}><MessageSquareReply /> Respond privately</button>;

  return <form className="live-private-response-form" onSubmit={submit}>
    <label htmlFor={`live-response-${question.id}`}>Private response</label>
    <textarea id={`live-response-${question.id}`} value={message} onChange={(event) => setMessage(event.target.value)} rows={3} maxLength={2000} placeholder="Write a response only this person will receive" required autoFocus />
    <small>This is delivered to their private Whisper inbox and is never shown to the audience.</small>
    {error && <p role="alert">{error}</p>}
    <div><button type="button" onClick={() => { setOpen(false); setError(""); }} disabled={sending}><X /> Cancel</button><button type="submit" disabled={sending || !message.trim()}><Send /> {sending ? "Sending" : "Send privately"}</button></div>
  </form>;
}
