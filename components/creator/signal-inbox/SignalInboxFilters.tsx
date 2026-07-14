"use client";

import { useState } from "react";
import type { PostResponse, SignalCategory } from "@/lib/types/api";
import { DEFAULT_SIGNAL_FILTERS, signalCategoryLabel, type SignalInboxFilters as FilterValues } from "@/lib/signal-inbox";

const CATEGORIES: SignalCategory[] = ["QUESTIONS", "STORIES", "ADVICE_REQUESTS", "CRITICISM", "REPEATED_THEMES", "POTENTIALLY_HARMFUL", "OTHER"];

interface Props {
  value: FilterValues;
  posts: PostResponse[];
  postsError: string;
  onApply: (filters: FilterValues) => void;
  onRetryPosts: () => void;
}

export default function SignalInboxFilters({ value, posts, postsError, onApply, onRetryPosts }: Props) {
  const [draft, setDraft] = useState(value);

  const update = <K extends keyof FilterValues>(key: K, next: FilterValues[K]) => setDraft((current) => ({ ...current, [key]: next }));

  return (
    <section className="signal-filters card" aria-label="Signal Inbox filters">
      <div className="signal-search-row">
        <label><span>Search Replies</span><input value={draft.search} onChange={(event) => update("search", event.target.value)} placeholder="Search real Reply text" /></label>
        <label><span>Sort</span><select value={draft.sort} onChange={(event) => update("sort", event.target.value as FilterValues["sort"])}><option value="VOLUME">Volume</option><option value="RECENCY">Recency</option><option value="URGENCY">Urgency</option><option value="UNANSWERED">Unanswered</option></select></label>
      </div>
      <div className="signal-filter-grid">
        <label><span>Post</span><select value={draft.postId} onChange={(event) => update("postId", event.target.value)} disabled={Boolean(postsError)}><option value="">All posts</option>{posts.map((post) => <option key={post.id} value={post.id}>{post.title}</option>)}</select></label>
        <label><span>Category</span><select value={draft.category} onChange={(event) => update("category", event.target.value as FilterValues["category"])}><option value="">All categories</option>{CATEGORIES.map((category) => <option key={category} value={category}>{signalCategoryLabel(category)}</option>)}</select></label>
        <label><span>Status</span><select value={draft.status} onChange={(event) => update("status", event.target.value as FilterValues["status"])}><option value="">All statuses</option><option value="OPEN">Open</option><option value="REVIEWED">Reviewed</option><option value="ARCHIVED">Archived</option><option value="ANSWERED">Answered</option></select></label>
        <label><span>Conversation</span><select value={draft.conversationMode} onChange={(event) => update("conversationMode", event.target.value as FilterValues["conversationMode"])}><option value="">All modes</option><option value="PUBLIC">Public Replies</option><option value="JUST_CREATOR">Just Creator</option><option value="CREATOR_CURATED">Creator-Curated</option><option value="FOLLOWERS_ONLY">Followers Only</option><option value="TOP_8_ONLY">Top 8 Only</option><option value="SUPPORTERS_ONLY">Supporters Only</option><option value="DISABLED">Replies Disabled</option></select></label>
        <label><span>From</span><input type="date" value={draft.from} onChange={(event) => update("from", event.target.value)} /></label>
        <label><span>To</span><input type="date" value={draft.to} onChange={(event) => update("to", event.target.value)} /></label>
      </div>
      {postsError && <div className="signal-filter-warning" role="alert"><span>Post filters unavailable: {postsError}</span><button type="button" onClick={onRetryPosts}>Retry</button></div>}
      <div className="signal-filter-actions"><button type="button" className="btn btn-ghost" onClick={() => { setDraft(DEFAULT_SIGNAL_FILTERS); onApply(DEFAULT_SIGNAL_FILTERS); }}>Reset</button><button type="button" className="btn btn-primary" onClick={() => onApply(draft)}>Apply filters</button></div>
    </section>
  );
}
