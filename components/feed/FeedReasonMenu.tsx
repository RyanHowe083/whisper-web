"use client";

import { EyeOff, MoreHorizontal, UserX, X } from "lucide-react";
import { useEffect, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { FeedItemResponse, FeedScope } from "@/lib/types/api";

interface FeedReasonMenuProps {
  item: FeedItemResponse;
  scope: FeedScope;
  removed: () => void;
  notify: (message: string) => void;
}

export default function FeedReasonMenu({ item, scope, removed, notify }: FeedReasonMenuProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiClient.post("/api/fan/feed/impressions", {
      itemType: item.itemType,
      itemId: item.itemId,
      creatorId: item.creatorId,
      feedSource: scope,
    }).catch((error) => console.error("Feed impression failed", error));
  }, [item.creatorId, item.itemId, item.itemType, scope]);

  const action = async (actionType: "NOT_INTERESTED" | "MUTE_CREATOR") => {
    setSaving(true);
    try {
      await apiClient.post("/api/fan/feed/actions", {
        itemType: item.itemType,
        itemId: item.itemId,
        creatorId: item.creatorId,
        feedSource: scope,
        actionType,
      });
      notify(actionType === "MUTE_CREATOR" ? `${item.creatorDisplayName ?? "Creator"} muted` : "We’ll show fewer posts like this");
      removed();
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "The feed preference could not be saved");
    } finally {
      setSaving(false);
      setOpen(false);
    }
  };

  return <div className="feed-reason"><span>{item.rankReasonLabel ?? "Recommendation details unavailable"}</span><button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Why am I seeing this?"><MoreHorizontal /> Why am I seeing this?</button>{open && <div className="feed-reason-popover" role="dialog" aria-label="Recommendation details"><button className="feed-reason-close" type="button" onClick={() => setOpen(false)} aria-label="Close"><X /></button><strong>Why you’re seeing this</strong><p>{item.rankReasonLabel ?? "Recommendation details are currently unavailable."}</p><button type="button" disabled={saving} onClick={() => void action("NOT_INTERESTED")}><EyeOff /> Not interested</button><button type="button" disabled={saving} onClick={() => void action("MUTE_CREATOR")}><UserX /> Mute {item.creatorDisplayName ?? "creator"}</button></div>}</div>;
}
