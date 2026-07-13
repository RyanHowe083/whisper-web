"use client";

import { AlertTriangle } from "lucide-react";

interface Props {
  duration: string;
  viewerCount: number;
  ending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function EndStreamDialog({ duration, viewerCount, ending, onCancel, onConfirm }: Props) {
  return <div className="studio-dialog-backdrop" role="presentation"><section className="studio-dialog" role="dialog" aria-modal="true" aria-labelledby="end-stream-title"><div className="studio-dialog-icon"><AlertTriangle /></div><h2 id="end-stream-title">End this stream?</h2><p>Your broadcast will stop for everyone watching. This cannot be undone.</p><dl><div><dt>Duration</dt><dd>{duration}</dd></div><div><dt>Watching now</dt><dd>{viewerCount}</dd></div></dl><div className="studio-dialog-actions"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={ending}>Keep streaming</button><button type="button" className="btn btn-danger" onClick={onConfirm} disabled={ending}>{ending ? "Ending stream…" : "End stream"}</button></div></section></div>;
}
