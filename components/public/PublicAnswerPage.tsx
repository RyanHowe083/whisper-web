"use client";

import Link from "next/link";
import { Check, Link2, Shield, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import LoadingSpinner from "@/components/LoadingSpinner";
import { apiClient, ApiError } from "@/lib/api/client";
import type { PublicAnswerResponse } from "@/lib/types/api";
import ReportDialog from "@/components/safety/ReportDialog";

export default function PublicAnswerPage({ answerId }: { answerId: string }) {
  const [answer, setAnswer] = useState<PublicAnswerResponse | null>(null);
  const [error, setError] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    apiClient.get<PublicAnswerResponse>(`/api/v1/public-answers/${answerId}`)
      .then((value) => {
        if (active) setAnswer(value);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof ApiError ? reason.message : "Public Answer could not be loaded");
      });
    return () => {
      active = false;
    };
  }, [answerId, reload]);

  const feedback = async (helpful: boolean) => {
    setSaving(true);
    setFeedbackError("");
    try {
      setAnswer(await apiClient.put<PublicAnswerResponse>(`/api/v1/public-answers/${answerId}/feedback`, { helpful }));
    } catch (reason) {
      setFeedbackError(reason instanceof ApiError ? reason.message : "Your feedback could not be saved");
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setFeedbackError("The Public Answer link could not be copied");
    }
  };

  return (
    <>
      <AppHeader />
      <main className="page-wrap public-answer-page">
        {!answer && !error && <LoadingSpinner />}
        {error && (
          <section className="card public-answer-error" role="alert">
            <h1>Public Answer unavailable</h1>
            <p>{error}</p>
            <div><button className="btn btn-primary" type="button" onClick={() => { setError(""); setReload((value) => value + 1); }}>Retry</button><Link className="btn btn-secondary" href="/">Return home</Link></div>
          </section>
        )}
        {answer && (
          <article className="card public-answer-detail">
            <span className="eyebrow"><Sparkles /> Public Answer</span>
            <blockquote>{answer.quotedText}</blockquote>
            {answer.similarReplyCount > 1 && <div className="public-answer-source-count">Inspired by {answer.similarReplyCount} eligible Replies with the same theme</div>}
            <p>{answer.response}</p>
            <div className="public-answer-privacy"><Shield />Participant identity is not part of this public response.</div>
            <section className="public-answer-feedback" aria-labelledby="public-answer-feedback-title">
              <h2 id="public-answer-feedback-title">Was this answer helpful?</h2>
              <div><button type="button" className={answer.viewerHelpful === true ? "selected" : ""} aria-pressed={answer.viewerHelpful === true} disabled={saving} onClick={() => void feedback(true)}><ThumbsUp /> Helpful <span>{answer.helpfulCount}</span></button><button type="button" className={answer.viewerHelpful === false ? "selected" : ""} aria-pressed={answer.viewerHelpful === false} disabled={saving} onClick={() => void feedback(false)}><ThumbsDown /> Not helpful <span>{answer.notHelpfulCount}</span></button></div>
              {feedbackError && <p role="alert">{feedbackError}</p>}
            </section>
            <footer>{answer.sourcePostId && <Link className="btn btn-secondary" href={`/c/${answer.creatorId}/p/${answer.sourcePostId}`}>View original post</Link>}<Link className="btn btn-secondary" href={`/c/${answer.creatorId}`}>View creator profile</Link><button className="btn btn-secondary" type="button" onClick={() => void copyLink()}>{copied ? <Check /> : <Link2 />}{copied ? "Link copied" : "Copy link"}</button><ReportDialog targetType="PUBLIC_ANSWER" targetId={answer.id} targetLabel="Public Answer" triggerClassName="btn btn-secondary" /></footer>
          </article>
        )}
      </main>
    </>
  );
}
