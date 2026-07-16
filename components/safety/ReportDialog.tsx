"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Flag, X } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ContentReportReceiptResponse, ModerationTargetType, ReportReason } from "@/lib/types/api";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import SignInPrompt from "@/components/auth/SignInPrompt";

const reasons: Array<{ value: ReportReason; label: string }> = [
  { value: "SPAM", label: "Spam or scam" },
  { value: "HARASSMENT", label: "Harassment or bullying" },
  { value: "HATE", label: "Hate speech" },
  { value: "SEXUAL_CONTENT", label: "Sexual content" },
  { value: "VIOLENCE", label: "Violence or credible threat" },
  { value: "SELF_HARM", label: "Self-harm or suicide" },
  { value: "ILLEGAL_ACTIVITY", label: "Illegal activity" },
  { value: "CHILD_SAFETY", label: "Child safety" },
  { value: "NON_CONSENSUAL_INTIMATE_CONTENT", label: "Non-consensual intimate content" },
  { value: "COPYRIGHT", label: "Copyright infringement" },
  { value: "IMPERSONATION", label: "Impersonation" },
  { value: "PRIVATE_INFORMATION", label: "Private information or doxxing" },
  { value: "OTHER", label: "Something else" },
];

interface ReportDialogProps {
  targetType: ModerationTargetType;
  targetId: string;
  targetLabel: string;
  triggerClassName?: string;
  triggerLabel?: string;
  onReported?: () => void;
}

export default function ReportDialog({ targetType, targetId, targetLabel, triggerClassName = "safety-report-trigger", triggerLabel = "Report", onReported }: ReportDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [received, setReceived] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const close = (event: KeyboardEvent) => { if (event.key === "Escape" && !sending) setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open, sending]);

  const close = () => {
    if (sending) return;
    setOpen(false);
    setReason("");
    setDetails("");
    setError("");
    setReceived(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason) return;
    setSending(true);
    setError("");
    try {
      await apiClient.post<ContentReportReceiptResponse>("/api/v1/reports", {
        targetType,
        targetId,
        reason,
        details: details.trim() || null,
      });
      setReceived(true);
      onReported?.();
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "ALREADY_REPORTED") setReceived(true);
      else setError(caught instanceof ApiError ? caught.message : "Your report could not be submitted. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return <>
    <button type="button" className={triggerClassName} onClick={() => Boolean(getAuthState().userId || process.env.NODE_ENV === "development" && getDevIdentity().userId) ? setOpen(true) : setSignInOpen(true)} aria-haspopup="dialog"><Flag />{triggerLabel}</button>
    {signInOpen && <SignInPrompt action={`report this ${targetLabel}`} close={() => setSignInOpen(false)} />}
    {open && createPortal(<div className="safety-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) close(); }}>
      <div className="safety-modal" role="dialog" aria-modal="true" aria-labelledby={`report-${targetId}-title`} tabIndex={-1} ref={dialogRef}>
        <header><div><span className="eyebrow"><Flag /> Safety</span><h2 id={`report-${targetId}-title`}>Report {targetLabel}</h2></div><button type="button" className="icon-button" onClick={close} aria-label="Close report dialog"><X /></button></header>
        {received ? <div className="report-received" role="status"><Check /><h3>Report received</h3><p>Thanks for helping keep Whisper safe. The person you reported will not see who submitted this report.</p><button type="button" className="btn btn-primary" onClick={close}>Done</button></div> : <form onSubmit={submit}>
          <label className="field-label" htmlFor={`report-reason-${targetId}`}>What is happening?</label>
          <select id={`report-reason-${targetId}`} className="field-input" value={reason} onChange={(event) => setReason(event.target.value as ReportReason)} required><option value="">Choose a reason</option>{reasons.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
          <label className="field-label" htmlFor={`report-details-${targetId}`}>More details <span>Optional</span></label>
          <textarea id={`report-details-${targetId}`} className="field-textarea" rows={4} maxLength={1000} value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Share context that will help the safety team review this." />
          {reason === "CHILD_SAFETY" && <p className="safety-critical-note">This report will immediately quarantine the content and escalate it for high-trust review.</p>}
          <p className="report-privacy-note">Reports are confidential. Do not include private information that is not needed for review.</p>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <footer><button type="button" className="btn btn-secondary" onClick={close}>Cancel</button><button type="submit" className="btn btn-danger" disabled={!reason || sending}>{sending ? "Submitting…" : "Submit report"}</button></footer>
        </form>}
      </div>
    </div>, document.body)}
  </>;
}
