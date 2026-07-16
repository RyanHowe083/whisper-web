"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { Edit3, Link2, MessageCircle, MoreHorizontal, Plus, Radio, Settings, Share2 } from "lucide-react";
import type { CreatorProfileResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import { apiClient, ApiError } from "@/lib/api/client";
import ProfilePeopleDialog from "@/components/profile/ProfilePeopleDialog";
import { resolveMediaUrl } from "@/lib/media";
import ReportDialog from "@/components/safety/ReportDialog";
import SignInPrompt from "@/components/auth/SignInPrompt";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";

interface CreatorHeaderProps {
  creator: CreatorProfileResponse;
  creatorId: string;
  firstPostId?: string;
  isOwner: boolean | null;
  following: boolean | null;
  followLoading: boolean;
  onFollow: () => void;
}

export default function CreatorHeader({
  creator,
  creatorId,
  isOwner,
  following,
  followLoading,
  onFollow,
}: CreatorHeaderProps) {
  const [showDm, setShowDm] = useState(false);
  const [dmMessage, setDmMessage] = useState("");
  const [dmSending, setDmSending] = useState(false);
  const [dmSent, setDmSent] = useState(false);
  const [dmError, setDmError] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [copied, setCopied] = useState(false);
  const [people, setPeople] = useState<"followers" | "following" | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [signInAction, setSignInAction] = useState<string | null>(null);
  const signedIn = Boolean(getAuthState().userId || process.env.NODE_ENV === "development" && getDevIdentity().userId);

  const copyProfile = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const shareProfile = async () => {
    if (!navigator.share) {
      await copyProfile();
      return;
    }
    try { await navigator.share({ title: creator.displayName, url: window.location.href }); }
    catch { }
  };

  const handleSendDm = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmMessage.trim()) return;
    setDmSending(true);
    setDmError(null);
    try {
      await apiClient.post("/api/messages", {
        recipientCreatorId: creatorId,
        message: dmMessage.trim(),
      });
      setDmMessage("");
      setDmSent(true);
      setTimeout(() => { setDmSent(false); setShowDm(false); }, 2500);
    } catch (err) {
      setDmError(err instanceof ApiError ? err.message : "Failed to send message.");
    } finally {
      setDmSending(false);
    }
  }, [dmMessage, creatorId]);

  const blockProfile = async () => {
    if (!signedIn) return setSignInAction("block this profile");
    try {
      await apiClient.post(`/api/v1/profiles/${creatorId}/block`, { reason: "Blocked from my Whisper experience" });
      setBlocked(true);
      setShowMore(false);
    } catch (caught) { setDmError(caught instanceof ApiError ? caught.message : "This profile could not be blocked."); }
  };

  return (
    <div style={{ marginBottom: 40 }}>
      <div
        style={{
          height: 160,
          background: resolveMediaUrl(creator.coverImageUrl)
            ? `url("${encodeURI(resolveMediaUrl(creator.coverImageUrl)!)}") center/cover no-repeat`
            : "var(--hero-gradient)",
          borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
          border: "1px solid var(--border)",
          borderBottom: "none",
          position: "relative",
        }}
      />
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderTop: "none",
          borderRadius: "0 0 var(--radius-lg) var(--radius-lg)",
          padding: "0 28px 28px",
          boxShadow: "var(--shadow-card)",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 16,
            marginBottom: 20,
            position: "relative",
          }}
        >
          <div style={{ marginTop: -48, flexShrink: 0, position: "relative", zIndex: 1 }}>
            <AvatarDisplay
              name={creator.displayName}
              avatarUrl={creator.avatarUrl}
              size={96}
              borderRadius="var(--radius)"
              border="3px solid var(--surface)"
              shadow="var(--shadow-purple)"
            />
          </div>
          <div style={{ paddingBottom: 4, flex: 1 }}>
            {creator.whispersEnabled ? (
              <span
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  fontSize: 12, fontWeight: 700, color: "var(--success)",
                  background: "var(--success-soft)", border: "1px solid var(--success-border)",
                  borderRadius: "var(--radius-pill)", padding: "3px 12px",
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
                Accepting replies
              </span>
            ) : (
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--faint)", background: "var(--canvas)", borderRadius: "var(--radius-pill)", padding: "3px 12px", border: "1px solid var(--border)" }}>
                Not accepting replies
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24, flexWrap: "wrap" as const }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1
              style={{
                fontSize: "clamp(22px,3vw,30px)",
                fontWeight: 800,
                color: "var(--ink)",
                margin: 0,
                marginBottom: creator.tagline ? 4 : 8,
                letterSpacing: "-.03em",
              }}
            >
              {creator.displayName}
            </h1>
            {creator.tagline && (
              <p
                style={{
                  fontSize: 13,
                  color: "var(--purple)",
                  fontWeight: 600,
                  margin: "0 0 8px",
                  letterSpacing: "-.01em",
                }}
              >
                {creator.tagline}
              </p>
            )}
            {creator.bio && (
              <p
                style={{
                  fontSize: 15,
                  color: "var(--slate)",
                  lineHeight: 1.6,
                  margin: 0,
                  maxWidth: 480,
                }}
              >
                {creator.bio}
              </p>
            )}
            <div className="public-profile-stats"><button type="button" onClick={() => setPeople("followers")} aria-haspopup="dialog"><strong>{creator.followerCount ?? 0}</strong><small>Followers</small></button><button type="button" onClick={() => setPeople("following")} aria-haspopup="dialog"><strong>{creator.followingCount ?? 0}</strong><small>Following</small></button></div>
          </div>
          {isOwner === true && <div className="profile-owner-actions"><Link href="/creator/profile" className="btn btn-secondary"><Edit3 /> Edit profile</Link><Link href="/?compose=1" className="btn btn-primary"><Plus /> New Post</Link>{creator.creatorToolsEnabled ? <Link href="/creator/live" className="btn btn-secondary"><Radio /> Go Live</Link> : <Link href="/onboarding/creator" className="btn btn-secondary">Creator tools</Link>}<Link href="/creator/profile" className="profile-icon-action" aria-label="Profile settings"><Settings /></Link></div>}
          {isOwner === false && <div className="profile-visitor-actions">{blocked ? <span className="profile-blocked-state">Profile blocked</span> : <>{following !== null && <button onClick={() => signedIn ? onFollow() : setSignInAction("follow this profile")} className={`btn ${following ? "btn-secondary" : "btn-primary"}`} type="button" disabled={followLoading}>{followLoading ? "Updating…" : following ? "Following" : "Follow"}</button>}<button onClick={() => signedIn ? setShowDm((state) => !state) : setSignInAction("send a message")} className="btn btn-secondary" type="button"><MessageCircle /> Message</button><button type="button" className="profile-icon-action" onClick={() => void shareProfile()} aria-label="Share profile"><Share2 /></button><div className="profile-more-wrap"><button type="button" className="profile-icon-action" onClick={() => setShowMore((value) => !value)} aria-expanded={showMore} aria-label="More profile actions"><MoreHorizontal /></button>{showMore && <div className="profile-overflow-menu"><button type="button" onClick={() => void copyProfile()}><Link2 />{copied ? "Link copied" : "Copy profile link"}</button><ReportDialog targetType="PROFILE" targetId={creatorId} targetLabel="profile" triggerClassName="danger" /><button type="button" className="danger" onClick={() => void blockProfile()}>Block profile</button></div>}</div></>}</div>}
        </div>

        {showDm && (
          <div style={{ marginTop: 20, padding: "18px 20px", background: "var(--canvas)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
            {dmSent ? (
              <div style={{ fontSize: 14, color: "var(--success)", fontWeight: 600, textAlign: "center" as const, padding: "6px 0" }}>
                ✓ Message sent to {creator.displayName}.
              </div>
            ) : (
              <form onSubmit={handleSendDm} style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)" }}>Message {creator.displayName}</div>
                <textarea
                  value={dmMessage}
                  onChange={(e) => setDmMessage(e.target.value)}
                  placeholder={`Send a message to ${creator.displayName}…`}
                  className="field-textarea"
                  rows={3}
                  maxLength={2000}
                  style={{ resize: "none" as const, fontSize: 14 }}
                  autoFocus
                />
                {dmError && <div style={{ fontSize: 12, color: "var(--danger)" }}>{dmError}</div>}
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="submit" disabled={dmSending || !dmMessage.trim()} className="btn btn-primary btn-sm">
                    {dmSending ? "…" : "Send"}
                  </button>
                  <button type="button" onClick={() => setShowDm(false)} className="btn btn-ghost btn-sm">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
        {signInAction && <SignInPrompt action={signInAction} close={() => setSignInAction(null)} />}
      </div>
      {people && <ProfilePeopleDialog profileId={creatorId} kind={people} close={() => setPeople(null)} />}
    </div>
  );
}
