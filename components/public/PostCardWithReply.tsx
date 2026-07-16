"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import { conversationDisclosure, conversationModeOptions, requiredReplyVisibility } from "@/lib/conversation";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import { getAuthState } from "@/lib/identity/auth";
import type { ConversationMode, PostResponse, ReplyResponse } from "@/lib/types/api";
import TimeDisplay from "@/components/TimeDisplay";
import PostMediaCarousel from "@/components/media/PostMediaCarousel";
import ReplyMediaAttachments from "@/components/media/ReplyMediaAttachments";
import ReportDialog from "@/components/safety/ReportDialog";
import SignInPrompt from "@/components/auth/SignInPrompt";

function ReplyThread({ postId, refreshKey, isOwner }: { postId: string; refreshKey: number; isOwner: boolean }) {
  const [replies, setReplies] = useState<ReplyResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [actionId, setActionId] = useState<string | null>(null);

  const creatorAction = async (reply: ReplyResponse, action: "HIDE" | "REMOVE" | "BLOCK") => {
    setActionId(reply.id);
    setError(null);
    try {
      if (action === "BLOCK") await apiClient.post(`/api/creator/whispers/${reply.id}/block`, { reason: "Blocked from creator space" });
      else await apiClient.patch(`/api/v1/creator/replies/${reply.id}/visibility`, { action });
      setReplies((current) => current?.filter((item) => item.id !== reply.id) ?? []);
    } catch (caught) { setError(caught instanceof ApiError ? caught.message : "The creator action could not be saved."); }
    finally { setActionId(null); }
  };

  useEffect(() => {
    apiClient.get<ReplyResponse[]>(`/api/v1/posts/${encodeURIComponent(postId)}/replies`)
      .then((items) => { setReplies(items); setError(null); })
      .catch((reason) => setError(reason instanceof ApiError ? reason.message : "Replies could not be loaded."));
  }, [postId, refreshKey, reload]);

  if (error) {
    return <div role="alert" className="inline-error">{error}<button type="button" className="btn btn-secondary btn-sm" onClick={() => { setError(null); setReplies(null); setReload((value) => value + 1); }}>Retry</button></div>;
  }
  if (!replies) return <div role="status" className="feed-loading">Loading replies…</div>;
  if (!replies.length) return <div className="empty-state compact"><strong>No public replies yet</strong><span>Be the first to join this conversation.</span></div>;

  return <div className="public-reply-list">{replies.map((reply) => <article key={reply.id} className="public-reply">
    {reply.sender ? <Link href={`/u/${reply.sender.userId}`} className="public-reply-person">
      <span className="avatar avatar-0 avatar-sm" role="img" aria-label={`${reply.sender.displayName ?? "Member"} avatar`} />
      <strong>{reply.sender.displayName ?? "Member"}</strong>
    </Link> : <strong>Member</strong>}
    <p>{reply.text}</p>
    <ReplyMediaAttachments mediaUrls={reply.mediaUrls} gifUrl={reply.gifUrl} />
    <footer><TimeDisplay iso={reply.createdAt} /><div className="reply-safety-actions">{isOwner && <><button type="button" disabled={actionId === reply.id} onClick={() => void creatorAction(reply, "HIDE")}>Hide</button><button type="button" disabled={actionId === reply.id} onClick={() => void creatorAction(reply, "REMOVE")}>Remove</button><button type="button" disabled={actionId === reply.id || !reply.sender} onClick={() => void creatorAction(reply, "BLOCK")}>Block</button></>}<ReportDialog targetType="REPLY" targetId={reply.id} targetLabel="reply" triggerClassName="safety-report-inline" /></div></footer>
  </article>)}</div>;
}

interface PostCardWithReplyProps {
  post: PostResponse;
  creatorId: string;
  creatorName: string;
  whispersEnabled: boolean;
  isOwner?: boolean;
}

export default function PostCardWithReply({ post, creatorId, creatorName, whispersEnabled, isOwner = false }: PostCardWithReplyProps) {
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [allowPublicAnswer, setAllowPublicAnswer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [owner, setOwner] = useState(isOwner);
  const [signInOpen, setSignInOpen] = useState(false);
  const identity = getDevIdentity();
  const auth = getAuthState();
  const isLoggedIn = !!(auth.userId || identity.userId);
  const mode: ConversationMode = post.conversationMode ?? "PUBLIC";
  const disclosure = conversationDisclosure(mode, creatorName);
  const modeLabel = conversationModeOptions.find((option) => option.value === mode)?.label ?? "Public Replies";
  const privateMode = mode === "JUST_CREATOR";
  const repliesOpen = whispersEnabled && mode !== "DISABLED";

  useEffect(() => {
    if (isOwner || !isLoggedIn) return;
    apiClient.get<{ id: string }>("/api/creator/profile").then((profile) => setOwner(profile.id === creatorId)).catch(() => setOwner(false));
  }, [creatorId, isLoggedIn, isOwner]);

  const handleSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post<ReplyResponse>(`/api/v1/posts/${encodeURIComponent(post.id)}/replies`, {
        text: message.trim(),
        visibility: requiredReplyVisibility(mode),
        anonymousToCreator: privateMode ? anonymous : false,
        allowPublicAnswer: privateMode ? allowPublicAnswer : false,
        mediaIds: [],
      });
      setMessage("");
      setAnonymous(false);
      setAllowPublicAnswer(false);
      setSent(true);
      setRefreshKey((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Your reply could not be sent.");
    } finally {
      setSubmitting(false);
    }
  }, [allowPublicAnswer, anonymous, message, mode, post.id, privateMode]);

  const previewLength = 280;
  const isLong = post.content.length > previewLength;

  return <article className="card post-with-replies">
    <div className="post-with-replies-content">
      <header className="post-with-replies-header">
        <h3>{post.title}</h3>
        <div><TimeDisplay iso={post.publishedAt ?? post.createdAt} /><ReportDialog targetType="POST" targetId={post.id} targetLabel="post" triggerClassName="safety-report-inline" /></div>
      </header>
      <div className="post-media"><PostMediaCarousel mediaUrl={post.mediaUrl} mediaUrls={post.mediaUrls} title={post.title} className="public-profile-media" /></div>
      {post.content && <div className="post-copy">{isLong && !expanded ? `${post.content.slice(0, previewLength)}…` : post.content}</div>}
      {isLong && <button type="button" className="text-button" onClick={() => setExpanded((value) => !value)}>{expanded ? "Show less" : "Read more"}</button>}
      {!privateMode && mode !== "DISABLED" && <ReplyThread postId={post.id} refreshKey={refreshKey} isOwner={owner} />}
    </div>

    {repliesOpen && isLoggedIn && <div className="reply-composer">
      {sent ? <div className="reply-success" role="status">Reply submitted successfully.<button type="button" className="text-button" onClick={() => setSent(false)}>Write another</button></div> : <form onSubmit={handleSubmit}>
        <div className="privacy-preview" aria-label="Reply privacy details">
          <strong>{modeLabel}</strong>
          <dl>
            <div><dt>Who can see this?</dt><dd>{disclosure.whoCanSee}</dd></div>
            <div><dt>Will my identity appear?</dt><dd>{disclosure.identityAppears}</dd></div>
            <div><dt>Can the creator answer publicly?</dt><dd>{disclosure.publicAnswer}</dd></div>
            <div><dt>Can the creator respond privately?</dt><dd>{disclosure.privateResponse}</dd></div>
          </dl>
        </div>
        <label className="field-label" htmlFor={`reply-${post.id}`}>Your reply</label>
        <textarea id={`reply-${post.id}`} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={`Reply to ${creatorName}…`} className="field-textarea" rows={3} maxLength={5000} />
        {privateMode && <fieldset className="privacy-consent">
          <legend>Privacy choices</legend>
          <label><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} /> Hide my identity from {creatorName}</label>
          <label><input type="checkbox" checked={allowPublicAnswer} onChange={(event) => setAllowPublicAnswer(event.target.checked)} /> Allow {creatorName} to answer this publicly without showing my identity</label>
        </fieldset>}
        {error && <div role="alert" className="inline-error">{error}</div>}
        <button type="submit" disabled={submitting || !message.trim()} className="btn btn-primary">{submitting ? "Submitting…" : "Submit reply"}</button>
      </form>}
    </div>}
    {repliesOpen && !isLoggedIn && <button className="btn btn-secondary guest-reply-cta" type="button" onClick={() => setSignInOpen(true)}>Sign in to reply</button>}
    {signInOpen && <SignInPrompt action="reply" close={() => setSignInOpen(false)} />}

    {repliesOpen && !isLoggedIn && <div className="reply-closed">Sign in to reply to {creatorName}.</div>}
    {!repliesOpen && <div className="reply-closed">Replies are currently closed. Existing replies keep their original visibility.</div>}
  </article>;
}
