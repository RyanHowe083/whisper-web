"use client";

import { useMemo, useState } from "react";
import { Check, Film, Pin, Search, Sparkles, X } from "lucide-react";
import type { LiveWhisperResponse } from "@/lib/types/api";
import LivePrivateResponse from "@/components/live/LivePrivateResponse";
import ReportDialog from "@/components/safety/ReportDialog";

interface UpdateRequest {
  status: string;
  pinned?: boolean;
  category?: string;
  moderationState?: string;
}

export default function LiveQuestionQueue({ questions, error, onRetry, onUpdate, onRespond }: { questions: LiveWhisperResponse[]; error: string; onRetry: () => void; onUpdate: (question: LiveWhisperResponse, request: UpdateRequest) => Promise<void>; onRespond: (question: LiveWhisperResponse, message: string, idempotencyKey: string) => Promise<void> }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [moderation, setModeration] = useState("ALL");
  const visible = useMemo(() => questions.filter((question) => (category === "ALL" || question.category === category) && (moderation === "ALL" || question.moderationState === moderation) && question.message.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.createdAt) - Date.parse(a.createdAt)), [category, moderation, query, questions]);

  return <div className="studio-private-list live-question-queue">
    <div className="live-queue-filters"><label><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search private questions" aria-label="Search private questions" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Question category"><option value="ALL">All categories</option><option value="QUESTIONS">Questions</option><option value="STORIES">Stories</option><option value="ADVICE_REQUESTS">Advice requests</option><option value="CRITICISM">Criticism</option><option value="OTHER">Other</option></select><select value={moderation} onChange={(event) => setModeration(event.target.value)} aria-label="Moderation state"><option value="ALL">All moderation</option><option value="ALLOWED">Allowed</option><option value="HELD">Held</option><option value="REMOVED">Removed</option></select></div>
    {error && <div className="studio-error" role="alert">{error}<button type="button" onClick={onRetry}>Retry</button></div>}
    {visible.length === 0 && !error ? <div className="studio-panel-empty"><Sparkles /><strong>{questions.length === 0 ? "No private questions yet" : "No questions match these filters"}</strong><span>Questions remain private and sender identity is never shown to viewers.</span></div> : visible.map((question) => <article key={question.id} className={`${question.status === "WAITING" ? "unread" : ""} ${question.moderationState === "HELD" ? "held" : ""}`}>
      <header><span>{question.anonymous ? "Anonymous sender" : "Identified sender"}{question.pinned && <Pin aria-label="Pinned" />}</span><time>{new Date(question.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></header>
      <p>{question.message}</p>
      <div className="live-question-capabilities"><span>{question.category.toLowerCase().replaceAll("_", " ")}</span><span>{question.moderationState.toLowerCase()}</span><span>Public Answer {question.publicAnswerConsent ? "allowed" : "denied"}</span><span>Clip {question.clipConsent ? "allowed" : "denied"}</span><span>{question.privateResponseSent ? "Private response sent" : question.canRespondPrivately ? "Private response available" : "No return identity"}</span></div>
      <LivePrivateResponse question={question} onRespond={onRespond} />
      <footer><span>{question.status.toLowerCase().replaceAll("_", " ")}</span><div><ReportDialog targetType="LIVE_QUESTION" targetId={question.id} targetLabel="live question" triggerClassName="live-report-action" triggerLabel="Report" /><button type="button" onClick={() => void onUpdate(question, { status: question.status, pinned: !question.pinned })} aria-label={question.pinned ? "Unpin question" : "Pin question"}><Pin /></button>{question.status === "WAITING" && <button type="button" onClick={() => void onUpdate(question, { status: "SELECTED" })} aria-label="Select question"><Sparkles /></button>}<button type="button" onClick={() => void onUpdate(question, { status: "ANSWERED" })} aria-label="Mark answered"><Check /></button><button type="button" disabled={!question.clipConsent} onClick={() => void onUpdate(question, { status: "CLIP_CANDIDATE" })} aria-label={question.clipConsent ? "Mark as clip candidate" : "Clip consent was not granted"}><Film /></button><button type="button" onClick={() => void onUpdate(question, { status: "DISMISSED", moderationState: "REMOVED" })} aria-label="Hide and dismiss question"><X /></button></div></footer>
    </article>)}
  </div>;
}
