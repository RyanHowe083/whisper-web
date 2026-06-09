"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import type { DevIdentity } from "@/lib/identity/dev-identity";
import type { FanInboxItemResponse, StitchResponse, CreatorProfileResponse, PostResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import StitchedItem from "@/components/public/StitchedItem";
import TimeDisplay from "@/components/TimeDisplay";
import StatusBadge from "@/components/StatusBadge";
import AvatarDisplay from "@/components/AvatarDisplay";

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

function SummaryCard({ count, label, chipClass }: { count: number; label: string; chipClass: string }) {
  return (
    <div style={{ flex: 1, minWidth: 120, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px 18px", boxShadow: "var(--shadow-sm)", textAlign: "center" as const }}>
      <div style={{ fontSize: 32, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.04em", lineHeight: 1, marginBottom: 6 }}>{count}</div>
      <span className={chipClass}>{label}</span>
    </div>
  );
}

export default function HomeFanPage() {
  const identity = useSyncExternalStore(subscribe, getSnap, getServerSnap);
  const [inbox, setInbox] = useState<FanInboxItemResponse[]>([]);
  const [stitches, setStitches] = useState<StitchResponse[]>([]);
  const [creator, setCreator] = useState<CreatorProfileResponse | null>(null);
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      identity.userId ? apiClient.get<FanInboxItemResponse[]>("/api/fan/inbox") : Promise.resolve([]),
      apiClient.get<StitchResponse[]>("/api/stitches"),
      identity.creatorId ? apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(identity.creatorId)}`) : Promise.resolve(null),
      identity.creatorId ? apiClient.get<PostResponse[]>(`/api/creators/${encodeURIComponent(identity.creatorId)}/posts`) : Promise.resolve([]),
    ]);
    if (results[0].status === "fulfilled") setInbox((results[0].value as FanInboxItemResponse[]) ?? []);
    if (results[1].status === "fulfilled") setStitches(((results[1].value as StitchResponse[]) ?? []).slice(0, 3));
    if (results[2].status === "fulfilled" && results[2].value) setCreator(results[2].value as CreatorProfileResponse);
    if (results[3].status === "fulfilled") setPosts(((results[3].value as PostResponse[]) ?? []).slice(0, 3));
    setLoading(false);
  }, [identity.userId, identity.creatorId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return <LoadingSpinner />;

  const waiting = inbox.filter((i) => i.status === "CREATED").length;
  const replied = inbox.filter((i) => i.status === "REPLIED").length;
  const publicAnswers = inbox.filter((i) => i.status === "STITCHED").length;

  return (
    <div style={{ maxWidth: "var(--content-wide)", margin: "0 auto", padding: "40px 24px" }}>
      <div style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, color: "var(--ink)", letterSpacing: "-.03em", marginBottom: 6 }}>
          My Whispers
        </h1>
        <p style={{ fontSize: 15, color: "var(--muted)" }}>Your private messages and creator responses.</p>
      </div>

      {inbox.length > 0 && (
        <div style={{ display: "flex", gap: 12, marginBottom: 36, flexWrap: "wrap" as const }}>
          <SummaryCard count={waiting} label="Waiting" chipClass="chip chip-new" />
          <SummaryCard count={replied} label="Replied" chipClass="chip chip-replied" />
          <SummaryCard count={publicAnswers} label="Answered Publicly" chipClass="chip chip-public" />
          <SummaryCard count={inbox.length} label="Total Sent" chipClass="chip" />
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 28, alignItems: "start" }}>
        <div>
          {inbox.length === 0 ? (
            <div className="card" style={{ padding: "40px 28px", textAlign: "center" as const }}>
              <div style={{ fontSize: 36, marginBottom: 14 }}>🔒</div>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>No whispers yet</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 20 }}>Find a creator and send your first private Whisper.</p>
              {creator && (
                <Link href={`/c/${encodeURIComponent(creator.id)}`} className="btn btn-primary">
                  Visit {creator.displayName}
                </Link>
              )}
            </div>
          ) : (
            <div className="card-surface" style={{ overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Recent Whispers</h2>
                <Link href="/inbox" style={{ fontSize: 13, color: "var(--purple)", fontWeight: 600 }}>View all →</Link>
              </div>
              {inbox.slice(0, 5).map((item) => (
                <Link key={item.whisperId} href="/inbox" style={{ display: "block", padding: "14px 20px", borderBottom: "1px solid var(--border)", textDecoration: "none" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {item.creatorDisplayName && <span style={{ fontSize: 12, fontWeight: 700, color: "var(--purple)" }}>{item.creatorDisplayName}</span>}
                      <StatusBadge status={item.status} />
                    </div>
                    <TimeDisplay iso={item.createdAt} />
                  </div>
                  <p style={{ fontSize: 14, color: "var(--slate)", margin: 0, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
                    {item.message}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {stitches.length > 0 && (
            <div style={{ marginTop: 28 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Recent Public Answers</h2>
                {creator && <Link href={`/c/${encodeURIComponent(creator.id)}/stitched`} style={{ fontSize: 13, color: "var(--purple)", fontWeight: 600 }}>View all →</Link>}
              </div>
              <div style={{ display: "flex", flexDirection: "column" as const, gap: 14 }}>
                {stitches.map((s) => <StitchedItem key={s.id} stitch={s} creatorId={creator?.id} />)}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column" as const, gap: 16 }}>
          {creator && (
            <div className="card" style={{ overflow: "visible" }}>
              <div style={{ height: 60, background: creator.coverImageUrl ? `url(${creator.coverImageUrl}) center/cover no-repeat` : "var(--hero-gradient)", borderRadius: "var(--radius-lg) var(--radius-lg) 0 0", overflow: "hidden" }} />
              <div style={{ padding: "0 20px 20px" }}>
                <div style={{ marginTop: -26, marginBottom: 12 }}>
                  <AvatarDisplay
                    name={creator.displayName}
                    avatarUrl={creator.avatarUrl}
                    size={52}
                    borderRadius="var(--radius-sm)"
                    border="3px solid var(--surface)"
                    shadow="var(--shadow-purple)"
                  />
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink)", marginBottom: 4, letterSpacing: "-.02em" }}>{creator.displayName}</div>
                {creator.bio && <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 12px", lineHeight: 1.5 }}>{creator.bio}</p>}
                {creator.whispersEnabled && <div style={{ marginBottom: 14 }}><span className="chip chip-replied">Accepting whispers</span></div>}
                <Link href={`/c/${encodeURIComponent(creator.id)}`} className="btn btn-primary btn-sm btn-full">
                  🔒 Ask Privately
                </Link>
              </div>
            </div>
          )}

          {posts.length > 0 && (
            <div className="card-surface" style={{ overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Recent Posts</h3>
              </div>
              {posts.map((post) => (
                <Link key={post.id} href={creator ? `/c/${encodeURIComponent(creator.id)}/p/${encodeURIComponent(post.id)}` : "#"} style={{ display: "block", padding: "12px 16px", borderBottom: "1px solid var(--border)", textDecoration: "none" }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)", marginBottom: 2, lineHeight: 1.3 }}>{post.title}</div>
                  <p style={{ fontSize: 12, color: "var(--muted)", margin: 0, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>{post.content}</p>
                </Link>
              ))}
            </div>
          )}

          <div className="privacy-notice">
            🔒 Whispers are private. Only creators see what you send.
          </div>
        </div>
      </div>
    </div>
  );
}

