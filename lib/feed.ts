import type { FeedPageResponse, FeedScope } from "@/lib/types/api";

export function feedLabel(scope: FeedScope): string {
  if (scope === "for-you") return "For You";
  if (scope === "following") return "Following";
  return "Topics";
}

export function mergeFeedPages(current: FeedPageResponse, next: FeedPageResponse): FeedPageResponse {
  const known = new Set(current.items.map((item) => `${item.itemType}-${item.itemId}`));
  return {
    items: [...current.items, ...next.items.filter((item) => !known.has(`${item.itemType}-${item.itemId}`))],
    nextCursor: next.nextCursor,
  };
}
