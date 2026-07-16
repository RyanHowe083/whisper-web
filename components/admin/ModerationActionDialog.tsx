"use client";

import { FormEvent, useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import type { ModerationFlagItem } from "@/lib/types/api";

const actions = [
  ["NO_ACTION", "Dismiss report"],
  ["CONTENT_HIDDEN", "Hide content"],
  ["CONTENT_REMOVED", "Remove content"],
  ["CONTENT_QUARANTINED", "Quarantine content"],
  ["USER_WARNED", "Warn user"],
  ["USER_RESTRICTED", "Restrict user"],
  ["USER_SUSPENDED", "Suspend user"],
  ["USER_BANNED", "Ban user"],
  ["ESCALATED_LEGAL", "Escalate for legal review"],
  ["ESCALATED_CHILD_SAFETY", "Escalate for child safety"],
] as const;

export default function ModerationActionDialog({ report, onClose, onSubmit, saving }: { report: ModerationFlagItem; onClose: () => void; onSubmit: (action: string, reason: string, notes: string) => Promise<void>; saving: boolean }) {
  const [action, setAction] = useState("NO_ACTION");
  const [reason, setReason] = useState(report.reason);
  const [notes, setNotes] = useState("");
  const notesRequired = action !== "NO_ACTION" && action !== "USER_WARNED";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit(action, reason, notes.trim());
  };

  return <div className="safety-modal-backdrop"><form className="safety-modal moderation-action-modal" role="dialog" aria-modal="true" aria-labelledby="moderation-action-title" onSubmit={submit}><header><div><span className="eyebrow"><ShieldAlert /> Enforcement</span><h2 id="moderation-action-title">Take moderation action</h2></div><button type="button" className="icon-button" onClick={onClose} disabled={saving} aria-label="Close"><X /></button></header><div className="moderation-target-summary"><strong>{report.contentType.replaceAll("_", " ")}</strong><span>{report.contentId}</span><small>Current status: {report.moderationStatus.toLowerCase()}</small></div><label className="field-label" htmlFor="enforcement-action">Action</label><select className="field-input" id="enforcement-action" value={action} onChange={(event) => setAction(event.target.value)}>{actions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><label className="field-label" htmlFor="enforcement-reason">Policy reason</label><input className="field-input" id="enforcement-reason" value={reason} onChange={(event) => setReason(event.target.value.toUpperCase().replaceAll(" ", "_"))} required /><label className="field-label" htmlFor="enforcement-notes">Moderator note <span>{notesRequired ? "Required" : "Optional"}</span></label><textarea className="field-textarea" id="enforcement-notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={4} required={notesRequired} placeholder="Record the evidence and policy basis for this decision." /><p className="report-privacy-note">This action and its before/after status will be written to the permanent moderation audit trail.</p><footer><button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className={action === "NO_ACTION" ? "btn btn-secondary" : "btn btn-danger"} disabled={saving || !reason || notesRequired && !notes.trim()}>{saving ? "Saving…" : "Confirm action"}</button></footer></form></div>;
}
