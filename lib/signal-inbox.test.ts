import { describe, expect, it } from "vitest";
import { DEFAULT_SIGNAL_FILTERS, mergeSignalClusters, signalCategoryLabel, signalInboxQuery } from "./signal-inbox";
import type { SignalClusterResponse } from "./types/api";

function cluster(id: string, replyCount: number): SignalClusterResponse {
  return {
    id,
    category: "QUESTIONS",
    representativeText: "Question",
    replyCount,
    publicAnswerEligibleReplyCount: replyCount,
    publicAnswerBlockReason: null,
    confidence: 0.78,
    lowConfidence: false,
    classifierVersion: "deterministic-v1",
    status: "OPEN",
    assignedModeratorUserId: null,
    publicAnswerId: null,
    postIds: [],
    representativeExamples: [],
    latestReplyAt: "2026-01-01T00:00:00Z",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };
}

describe("Signal Inbox helpers", () => {
  it("deduplicates cursor pages and keeps the authoritative update", () => {
    expect(mergeSignalClusters([cluster("a", 1)], [cluster("a", 2), cluster("b", 1)])).toEqual([
      cluster("a", 2),
      cluster("b", 1),
    ]);
  });

  it("uses creator-facing category names", () => {
    expect(signalCategoryLabel("POTENTIALLY_HARMFUL")).toBe("Potentially Harmful");
    expect(signalCategoryLabel("ADVICE_REQUESTS")).toBe("Advice Requests");
  });

  it("builds API filters without placeholder values", () => {
    const query = new URLSearchParams(signalInboxQuery({ ...DEFAULT_SIGNAL_FILTERS, category: "QUESTIONS", search: "  launch  " }, "next"));
    expect(query.get("category")).toBe("QUESTIONS");
    expect(query.get("search")).toBe("launch");
    expect(query.get("cursor")).toBe("next");
    expect(query.has("postId")).toBe(false);
  });
});
