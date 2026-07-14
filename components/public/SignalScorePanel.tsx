"use client";

import { ChevronDown, Info, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { SignalScoreExplanationResponse } from "@/lib/types/api";

export default function SignalScorePanel({ creatorId }: { creatorId: string }) {
  const [data, setData] = useState<SignalScoreExplanationResponse | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    apiClient.get<SignalScoreExplanationResponse>(`/api/v1/creators/${creatorId}/signal-score`)
      .then((value) => {
        if (active) setData(value);
      })
      .catch((reason) => {
        if (!active || reason instanceof ApiError && reason.status === 401) return;
        setError(reason instanceof ApiError ? reason.message : "Signal Score could not be loaded");
      });
    return () => {
      active = false;
    };
  }, [creatorId, reload]);

  if (!data && !error) return null;

  if (error) {
    return (
      <section className="signal-score-panel card" role="alert">
        <span><Info /><strong>Signal Score unavailable</strong></span>
        <p>{error}</p>
        <button type="button" onClick={() => { setError(""); setData(null); setReload((value) => value + 1); }}><RotateCcw /> Retry</button>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section className="signal-score-panel card">
      <button type="button" className="signal-score-summary" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span><Info /><span><strong>Your Signal Score</strong><small>With this creator &middot; rolling 90 days</small></span></span>
        <b>{data.rollingScore90d}</b>
        <ChevronDown />
      </button>
      {open && (
        <div className="signal-score-detail">
          <p>{data.calculation}</p>
          {data.events.length ? (
            <ul>
              {data.events.map((event, index) => (
                <li key={`${event.occurredAt}-${index}`}>
                  <span><strong>{event.activity}</strong><small>{new Date(event.occurredAt).toLocaleDateString()}{event.exclusionReason ? ` - ${event.exclusionReason}` : ""}</small></span>
                  <b className={event.points < 0 ? "negative" : ""}>{event.points > 0 ? "+" : ""}{event.points}</b>
                </li>
              ))}
            </ul>
          ) : <p>No eligible relationship activity is recorded in this window.</p>}
        </div>
      )}
    </section>
  );
}
