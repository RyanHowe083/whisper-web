"use client";

import Link from "next/link";
import type { SignalClusterResponse, SignalClusterStatus } from "@/lib/types/api";
import { safeSignalConfidence, signalCategoryLabel } from "@/lib/signal-inbox";

interface Props {
  cluster: SignalClusterResponse;
  selected: boolean;
  busy: boolean;
  onSelected: (selected: boolean) => void;
  onStatus: (status: SignalClusterStatus) => void;
  onCreatePublicAnswer: () => void;
}

export default function SignalClusterCard({ cluster, selected, busy, onSelected, onStatus, onCreatePublicAnswer }: Props) {
  const harmful = cluster.category === "POTENTIALLY_HARMFUL";
  return (
    <article className={`signal-cluster card${harmful ? " harmful" : ""}`}>
      <header>
        <label className="signal-select"><input type="checkbox" checked={selected} onChange={(event) => onSelected(event.target.checked)} aria-label={`Select ${signalCategoryLabel(cluster.category)} cluster`} /></label>
        <div className="signal-cluster-heading"><span className="signal-category">{signalCategoryLabel(cluster.category)}</span><span className={`signal-confidence${cluster.lowConfidence ? " low" : ""}`}>{safeSignalConfidence(cluster)}</span></div>
        <div className="signal-cluster-count"><strong>{cluster.replyCount}</strong><span>{cluster.replyCount === 1 ? "Reply" : "Replies"}</span></div>
      </header>
      <h2>{cluster.representativeText}</h2>
      <div className="signal-cluster-meta"><span>{cluster.status.charAt(0) + cluster.status.slice(1).toLowerCase()}</span><span>Updated {new Date(cluster.latestReplyAt).toLocaleString()}</span></div>
      <div className="signal-examples">
        <h3>Representative examples</h3>
        {cluster.representativeExamples.map((example) => (
          <div key={example.replyId} className="signal-example">
            <p>{example.message}</p>
            <div><span>{example.conversationMode.replaceAll("_", " ").toLowerCase()}</span><span>{example.publicAnswerAllowed ? "Public Answer allowed" : "Private reuse not allowed"}</span><Link href={`/creator/posts/${encodeURIComponent(example.postId)}`}>Open post</Link></div>
          </div>
        ))}
      </div>
      <footer>
        <span>{cluster.publicAnswerEligibleReplyCount > 0 ? `${cluster.publicAnswerEligibleReplyCount} approved ${cluster.publicAnswerEligibleReplyCount === 1 ? "Reply has" : "Replies have"} valid Public Answer consent.` : cluster.publicAnswerBlockReason || "Participant identities stay private and are not included in this cluster."}</span>
        <div>
          {cluster.publicAnswerId ? <Link className="btn btn-secondary btn-sm" href={`/public-answers/${encodeURIComponent(cluster.publicAnswerId)}`}>View Public Answer</Link> : cluster.publicAnswerEligibleReplyCount > 0 ? <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={onCreatePublicAnswer}>Create Public Answer</button> : <button type="button" className="btn btn-primary btn-sm" disabled title={cluster.publicAnswerBlockReason || undefined}>Create Public Answer</button>}
          {cluster.status !== "ANSWERED" && cluster.status !== "REVIEWED" && <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => onStatus("REVIEWED")}>Mark reviewed</button>}
          {cluster.status === "REVIEWED" && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => onStatus("OPEN")}>Reopen</button>}
          {cluster.status !== "ANSWERED" && cluster.status !== "ARCHIVED" && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => onStatus("ARCHIVED")}>Archive</button>}
        </div>
      </footer>
    </article>
  );
}
