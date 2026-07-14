import type { ConversationMode, SignalCategory, SignalClusterResponse, SignalClusterStatus, SignalInboxSort } from "@/lib/types/api";

export interface SignalInboxFilters {
  postId: string;
  category: SignalCategory | "";
  status: SignalClusterStatus | "";
  conversationMode: ConversationMode | "";
  search: string;
  sort: SignalInboxSort;
  from: string;
  to: string;
}

export const DEFAULT_SIGNAL_FILTERS: SignalInboxFilters = {
  postId: "",
  category: "",
  status: "",
  conversationMode: "",
  search: "",
  sort: "VOLUME",
  from: "",
  to: "",
};

const CATEGORY_LABELS: Record<SignalCategory, string> = {
  QUESTIONS: "Questions",
  STORIES: "Stories",
  ADVICE_REQUESTS: "Advice Requests",
  CRITICISM: "Criticism",
  REPEATED_THEMES: "Repeated Themes",
  POTENTIALLY_HARMFUL: "Potentially Harmful",
  OTHER: "Other",
};

export function signalCategoryLabel(category: SignalCategory): string {
  return CATEGORY_LABELS[category];
}

export function mergeSignalClusters(current: SignalClusterResponse[], incoming: SignalClusterResponse[]): SignalClusterResponse[] {
  const merged = new Map(current.map((cluster) => [cluster.id, cluster]));
  incoming.forEach((cluster) => merged.set(cluster.id, cluster));
  return Array.from(merged.values());
}

export function safeSignalConfidence(cluster: SignalClusterResponse): string {
  return cluster.lowConfidence ? "Low-confidence grouping" : "Deterministic grouping";
}

export function signalInboxQuery(filters: SignalInboxFilters, cursor?: string | null): string {
  const query = new URLSearchParams({ sort: filters.sort, limit: "30" });
  if (filters.postId) query.set("postId", filters.postId);
  if (filters.category) query.set("category", filters.category);
  if (filters.status) query.set("status", filters.status);
  if (filters.conversationMode) query.set("conversationMode", filters.conversationMode);
  if (filters.search.trim()) query.set("search", filters.search.trim());
  if (filters.from) query.set("from", new Date(`${filters.from}T00:00:00`).toISOString());
  if (filters.to) query.set("to", new Date(`${filters.to}T23:59:59.999`).toISOString());
  if (cursor) query.set("cursor", cursor);
  return query.toString();
}
