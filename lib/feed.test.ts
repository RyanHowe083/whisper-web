import { describe, expect, it } from "vitest";
import { feedLabel, mergeFeedPages } from "./feed";
import type { FeedItemResponse } from "./types/api";

function item(id: string): FeedItemResponse {
  return { itemId: id, itemType: "CREATOR_POST", creatorId: "creator", creatorDisplayName: "Creator", creatorAvatarUrl: null, title: "Post", previewText: "Persisted post", mediaPreviewUrl: null, createdAt: "2026-07-14T00:00:00Z", rankReasonCode: "FOLLOW_CREATOR", rankReasonLabel: "You follow this creator", actionLabel: "Reply", destinationUrl: `/c/creator/p/${id}`, promoted: false, conversationMode: "PUBLIC", audience: "PUBLIC" };
}

describe("feed navigation", () => {
  it("names all three distinct feed scopes", () => {
    expect([feedLabel("for-you"), feedLabel("following"), feedLabel("topics")]).toEqual(["For You", "Following", "Topics"]);
  });

  it("merges cursor pages without duplicate posts", () => {
    const result = mergeFeedPages({ items: [item("one")], nextCursor: "first" }, { items: [item("one"), item("two")], nextCursor: null });
    expect(result.items.map((value) => value.itemId)).toEqual(["one", "two"]);
    expect(result.nextCursor).toBeNull();
  });
});
