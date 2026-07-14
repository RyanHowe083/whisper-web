"use client";

import Link from "next/link";
import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { PublicAnswerResponse, SignalClusterResponse } from "@/lib/types/api";

interface Props {
  cluster: SignalClusterResponse;
  onClose: () => void;
  onPublished: (answer: PublicAnswerResponse) => void;
}

export default function ClusterPublicAnswerDialog({ cluster, onClose, onPublished }: Props) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<PublicAnswerResponse | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPublishing(true);
    setError("");
    try {
      const result = await apiClient.post<PublicAnswerResponse>(`/api/creator/signal-inbox/clusters/${encodeURIComponent(cluster.id)}/public-answers`, { summarizedQuestion: question, answer });
      setPublished(result);
      onPublished(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The Public Answer could not be published");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="signal-answer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !publishing) onClose(); }}>
      <section className="signal-answer-dialog card" role="dialog" aria-modal="true" aria-labelledby="cluster-answer-title">
        <header><div><span>Public Answer</span><h2 id="cluster-answer-title">Answer a shared theme</h2></div><button type="button" onClick={onClose} disabled={publishing} aria-label="Close Public Answer composer">&times;</button></header>
        {published ? (
          <div className="signal-answer-success" role="status"><strong>Public Answer published</strong><p>{published.similarReplyCount} eligible {published.similarReplyCount === 1 ? "Reply was" : "Replies were"} included. Participant identity was not published.</p><div><Link className="btn btn-primary" href={`/public-answers/${encodeURIComponent(published.id)}`}>View Public Answer</Link><button type="button" className="btn btn-ghost" onClick={onClose}>Done</button></div></div>
        ) : (
          <form onSubmit={submit}>
            <div className="signal-answer-privacy"><strong>{cluster.publicAnswerEligibleReplyCount} eligible {cluster.publicAnswerEligibleReplyCount === 1 ? "Reply" : "Replies"}</strong><span>Only approved public Replies and private Replies with explicit Public Answer consent will be included.</span><span>No sender identity or source Reply link will be public.</span></div>
            <label><span>Summarized question</span><textarea required maxLength={1000} rows={3} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Write the shared question in your own words" /></label>
            <label><span>Your answer</span><textarea required maxLength={10000} rows={7} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Write your Public Answer" /></label>
            {error && <div className="signal-answer-error" role="alert">{error}</div>}
            <footer><button type="button" className="btn btn-ghost" onClick={onClose} disabled={publishing}>Cancel</button><button type="submit" className="btn btn-primary" disabled={publishing || !question.trim() || !answer.trim()}>{publishing ? "Publishing..." : "Publish Public Answer"}</button></footer>
          </form>
        )}
      </section>
    </div>
  );
}
