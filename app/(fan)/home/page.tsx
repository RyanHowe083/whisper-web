"use client";

import { useEffect, useState, useCallback, useSyncExternalStore, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { DevIdentity } from "@/lib/identity/dev-identity";
import type { FeedItemResponse, FollowStatusResponse, FeedPageResponse, WhisperResponse, LiveSessionResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import TimeDisplay from "@/components/TimeDisplay";
import AvatarDisplay from "@/components/AvatarDisplay";
import FollowButton from "@/components/FollowButton";

const FEED_LIMIT = 20;

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}
let cachedId: DevIdentity = { userId: null, creatorId: null };
function getSnap(): DevIdentity {
  const n = getDevIdentity();
  if (n.userId !== cachedId.userId || n.creatorId !== cachedId.creatorId) cachedId = n;
  return cachedId;
}
function getServerSnap(): DevIdentity { return cachedId; }

function InlineReply({ postId, creatorId, creatorName }: { postId: string; creatorId: string; creatorName: string }) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [thread, setThread] = useState<WhisperResponse[]>([]);
  const [threadLoaded, setThreadLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadThread = useCallback(async () => {
    try {
      const data = await apiClient.get<WhisperResponse[]>(`/api/fan/posts/${encodeURIComponent(postId)}/whispers`);
      setThread(data);
      setThreadLoaded(true);
    } catch {
      setThreadLoaded(true);
    }
  }, [postId]);

  useEffect(() => { loadThread(); }, [loadThread]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post(`/api/creators/${encodeURIComponent(creatorId)}/whispers`, {
        postId,
        message: message.trim(),
      });
      setMessage("");
      await loadThread();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ borderTop: "1px solid var(--border)", background: "var(--canvas)" }} onClick={(e) => e.stopPropagation()}>
      {threadLoaded && thread.length > 0 && (
        <div style={{ padding: "12px 20px 0", display: "flex", flexDirection: "column" as const, gap: 8 }}>
          {thread.map((w) => (
            <div key={w.id}>
              <div style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.5, padding: "6px 10px", background: "var(--surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", marginBottom: 2 }}>You</div>
                {w.message}
              </div>
              {w.replyMessage && (
                <div style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.5, padding: "6px 10px", background: "var(--soft-lavender)", borderRadius: 8, marginTop: 4, marginLeft: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--purple)", marginBottom: 2 }}>{creatorName}</div>
                  {w.replyMessage}
                </div>
              )}
              {w.creatorReaction && !w.replyMessage && (
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, marginLeft: 10 }}>
                  Reacted: {w.creatorReaction === "LOVE" ? "❤️" : w.creatorReaction === "WOW" ? "😮" : w.creatorReaction === "THANKS" ? "🙏" : w.creatorReaction}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <div style={{ padding: "12px 20px" }}>
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <div style={{ flex: 1 }}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Reply to ${creatorName}…`}
              className="field-textarea"
              rows={2}
              maxLength={2000}
              style={{ resize: "none" as const, fontSize: 13 }}
            />
            {error && <div style={{ fontSize: 12, color: "var(--danger)", marginTop: 2 }}>{error}</div>}
          </div>
          <button
            type="submit"
            disabled={submitting || !message.trim()}
            className="btn btn-primary btn-sm"
            style={{ alignSelf: "flex-end", flexShrink: 0 }}
          >
            {submitting ? "…" : "Reply"}
          </button>
        </form>
      </div>
    </div>
  );
}

function FeedCard({
  item,
  initialFollowing,
  userId,
  currentCreatorId,
  onFollowChange,
}: {
  item: FeedItemResponse;
  initialFollowing: boolean;
  userId: string | null;
  currentCreatorId: string | null;
  onFollowChange?: (creatorId: string, following: boolean) => void;
}) {
  const router = useRouter();
  const isLive = item.itemType === "LIVE_SESSION";
  const isStitch = item.itemType === "PUBLIC_STITCH";
  const isPost = item.itemType === "CREATOR_POST";
  const isOwnPost = isPost && item.creatorId === currentCreatorId;
  const impressionFired = useRef(false);

  useEffect(() => {
    if (impressionFired.current || !item.itemId || !item.creatorId) return;
    impressionFired.current = true;
    apiClient.post("/api/fan/feed/impressions", {
      itemType: item.itemType,
      itemId: item.itemId,
      creatorId: item.creatorId,
      feedSource: "HOME",
    }).catch(() => {});
  }, [item.creatorId, item.itemId, item.itemType]);

  const handleCardClick = () => {
    if ((!isPost || isOwnPost) && item.destinationUrl) router.push(item.destinationUrl);
  };

  return (
    <div
      className="card"
      style={{ overflow: "hidden", cursor: ((!isPost || isOwnPost) && item.destinationUrl) ? "pointer" : "default" }}
      onClick={handleCardClick}
    >
      {isLive && (
        <div style={{ height: 4, background: "linear-gradient(90deg, #dc2626, #991b1b)" }} />
      )}
      {item.promoted && (
        <div style={{ height: 4, background: "linear-gradient(90deg, var(--purple), var(--glow-violet))" }} />
      )}
      <div style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AvatarDisplay
              name={item.creatorDisplayName ?? "?"}
              avatarUrl={item.creatorAvatarUrl}
              size={36}
              borderRadius="var(--radius-sm)"
            />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>
                {item.creatorDisplayName}
              </div>
              {item.rankReasonLabel && (
                <div style={{ fontSize: 11, color: isLive ? "var(--danger)" : "var(--muted)", fontWeight: isLive ? 700 : 400 }}>
                  {isLive && "🔴 "}{item.rankReasonLabel}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
            {item.promoted && (
              <span style={{ fontSize: 10, fontWeight: 700, color: "var(--purple)", background: "var(--soft-lavender)", padding: "2px 8px", borderRadius: "var(--radius-pill)", letterSpacing: ".05em" }}>
                PROMOTED
              </span>
            )}
            <TimeDisplay iso={item.createdAt} />
          </div>
        </div>

        {item.title && (
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: "0 0 6px", letterSpacing: "-.02em", lineHeight: 1.3 }}>
            {isPost && !isOwnPost && item.destinationUrl ? (
              <Link href={item.destinationUrl} style={{ color: "inherit", textDecoration: "none" }} onClick={(e) => e.stopPropagation()}>
                {item.title}
              </Link>
            ) : item.title}
          </h3>
        )}
        {item.previewText && !isStitch && (
          <p style={{ fontSize: 14, color: "var(--slate)", margin: "0 0 14px", lineHeight: 1.55, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {item.previewText}
          </p>
        )}
        {isStitch && (
          <div style={{ padding: "8px 12px", background: "var(--signal-gradient)", borderRadius: "var(--radius-sm)", marginBottom: 14, borderLeft: "3px solid var(--purple)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", marginBottom: 4 }}>PUBLIC ANSWER</div>
            <p style={{ fontSize: 13, color: "var(--ink)", margin: 0, lineHeight: 1.5 }}>{item.previewText}</p>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, alignItems: "center" }} onClick={(e) => e.stopPropagation()}>
          {item.destinationUrl && (!isPost || isOwnPost) && (
            <Link href={item.destinationUrl} className={`btn btn-sm ${isLive ? "btn-primary" : "btn-secondary"}`}>
              {item.actionLabel ?? "View"}
            </Link>
          )}
          {item.creatorId && !isOwnPost && (
            <FollowButton creatorId={item.creatorId} initialFollowing={initialFollowing} compact onFollowChange={onFollowChange} />
          )}
        </div>
      </div>

      {isPost && !isOwnPost && userId && item.creatorId && (
        <InlineReply
          postId={item.itemId}
          creatorId={item.creatorId}
          creatorName={item.creatorDisplayName ?? "Creator"}
        />
      )}
    </div>
  );
}

export default function HomeFanPage() {
  const identity = useSyncExternalStore(subscribe, getSnap, getServerSnap);
  const [feed, setFeed] = useState<FeedItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [followedCreatorIds, setFollowedCreatorIds] = useState<Set<string>>(new Set());
  const [liveSessions, setLiveSessions] = useState<LiveSessionResponse[]>([]);

  useEffect(() => {
    if (!identity.userId) return;
    apiClient.get<FollowStatusResponse[]>("/api/fan/following")
      .then((follows) => setFollowedCreatorIds(new Set(follows.map((f) => f.creatorId))))
      .catch(() => {});
  }, [identity.userId]);

  const fetchFeed = useCallback(async (cursor?: string, append = false) => {
    if (!identity.userId) {
      setLoading(false);
      return;
    }
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const url = `/api/fan/feed?limit=${FEED_LIMIT}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
      const response = await fetch(
        url,
        {
          headers: {
            "Content-Type": "application/json",
            ...(typeof window !== "undefined" && localStorage.getItem("whisper_auth_token")
              ? { Authorization: `Bearer ${localStorage.getItem("whisper_auth_token")}` }
              : {}),
            ...(process.env.NODE_ENV === "development" && identity.userId
              ? { "X-User-Id": identity.userId }
              : {}),
            ...(process.env.NODE_ENV === "development" && identity.creatorId
              ? { "X-Creator-Id": identity.creatorId }
              : {}),
          },
        }
      );
      if (!response.ok) throw new Error("Feed fetch failed");
      const data: FeedPageResponse = await response.json();
      const nc = data.nextCursor ?? null;
      setNextCursor(nc);
      if (append) {
        setFeed((prev) => [...prev, ...(data.items ?? [])]);
      } else {
        setFeed(data.items ?? []);
      }
    } catch {
      if (!append) setFeed([]);
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  }, [identity.userId, identity.creatorId]);

  useEffect(() => { fetchFeed(); }, [fetchFeed]);
  useEffect(() => { apiClient.get<LiveSessionResponse[]>("/api/live/active").then(setLiveSessions).catch(() => setLiveSessions([])); }, []);

  const handleLoadMore = () => {
    if (nextCursor) fetchFeed(nextCursor, true);
  };

  const handleFollowChange = useCallback((creatorId: string, following: boolean) => {
    setFollowedCreatorIds(prev => {
      const next = new Set(prev);
      if (following) next.add(creatorId); else next.delete(creatorId);
      return next;
    });
    fetchFeed();
  }, [fetchFeed]);

  if (loading) return <LoadingSpinner />;

  if (!identity.userId) {
    return (
      <div style={{ maxWidth: 520, margin: "80px auto", padding: "0 24px", textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 20 }}>🔒</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "var(--ink)", marginBottom: 12 }}>Sign in to see your feed</h1>
        <p style={{ fontSize: 15, color: "var(--muted)", marginBottom: 28, lineHeight: 1.65 }}>
          Your home feed shows content from creators you follow and engage with.
        </p>
        <Link href="/login" className="btn btn-primary">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="screen-shell">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: "clamp(22px,3.5vw,30px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 4 }}>
          Home
        </h1>
        <div className="tabs" style={{ marginTop: 14 }}><Link href="/home" className="tab active">For You</Link><Link href="/following" className="tab">Following</Link></div>
      </div>

      <div className="three-column">
        <aside className="rail" aria-label="Live now">
          <h2 className="rail-title">Live Now</h2>
          {liveSessions.length === 0 ? <div className="surface" style={{ padding: 16, color: "var(--muted)", fontSize: 13 }}>No one is live right now.</div> : liveSessions.slice(0, 5).map((session) => <Link key={session.id} href={`/live/${session.id}`} className="surface" style={{ padding: 14, color: "var(--ink)" }}><span className="status-dot" style={{ display: "inline-block", marginRight: 8 }} /><strong style={{ fontSize: 13 }}>{session.title}</strong></Link>)}
          <Link href="/live" className="btn btn-secondary btn-sm">Explore live</Link>
        </aside>
        <div>
          {feed.length === 0 ? (
            <div className="card" style={{ padding: "48px 28px", textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>✨</div>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Your feed is empty</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 20, lineHeight: 1.6 }}>
                Follow people and reply to posts to see their content here.
              </p>
              <Link href="/search" className="btn btn-primary btn-sm">Find creators</Link>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {feed.map((item) => (
                  <FeedCard
                    key={`${item.itemType}-${item.itemId}`}
                    item={item}
                    initialFollowing={item.creatorId ? followedCreatorIds.has(item.creatorId) : false}
                    userId={identity.userId}
                    currentCreatorId={identity.creatorId}
                    onFollowChange={handleFollowChange}
                  />
                ))}
              </div>
              {nextCursor && (
                <div style={{ textAlign: "center", marginTop: 24 }}>
                  <button
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="btn btn-secondary"
                    style={{ minWidth: 140 }}
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                </div>
              )}
              {!nextCursor && feed.length > 0 && (
                <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "var(--faint)" }}>
                  You&apos;re all caught up.
                </p>
              )}
            </>
          )}
        </div>

        <aside className="rail" aria-label="Discover">
          <div className="card" style={{ padding: "16px 20px" }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", marginBottom: 12 }}>Discover</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Link href="/clips" style={{ fontSize: 14, color: "var(--purple)", fontWeight: 500 }}>Featured clips</Link>
              <Link href="/search" style={{ fontSize: 14, color: "var(--purple)", fontWeight: 500 }}>Find creators</Link>
              <Link href="/creator/posts" style={{ fontSize: 14, color: "var(--purple)", fontWeight: 500 }}>Create a post</Link>
            </div>
          </div>

          <div className="privacy-notice">
            Your feed activity is private.
          </div>
        </aside>
      </div>
    </div>
  );
}
