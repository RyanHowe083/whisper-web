"use client";

import { Bookmark, Check, Heart, Image as ImageIcon, Plus, Radio, Search, Settings, Shield, Sparkles, Users, X } from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, PostResponse, ProfileListPageResponse, ProfileListUserResponse, RepostResponse, SavedPostsPageResponse } from "@/lib/types/api";
import PublicTopEight from "@/components/public/PublicTopEight";
import Link from "next/link";
import AvatarDisplay from "@/components/AvatarDisplay";
import { ClipPreview } from "@/components/media/MediaRenderer";
import SharedMediaGrid from "@/components/media/MediaGrid";
import SavedPostCard from "@/components/profile/SavedPostCard";
import RepostCard from "@/components/reposts/RepostCard";
import { getMediaType, isRenderableMedia, postMediaUrls, resolveMediaUrl } from "@/lib/media";
import PostMediaCarousel from "@/components/media/PostMediaCarousel";

type ProfileTab = "posts" | "media" | "clips" | "saved";

interface Props {
  tab: ProfileTab;
  setTab: (value: ProfileTab) => void;
  openSettings: () => void;
  editProfile: () => void;
  newPost: () => void;
  goLive: () => void;
  profile: CreatorProfileResponse | null;
  posts: PostResponse[];
  reposts: RepostResponse[];
  clips: ClipResponse[];
  toggleFollow: (creatorId: string) => Promise<boolean>;
  openCreator: (creatorId: string) => void;
  openLightbox: (url: string, title?: string) => void;
  notify: (message: string) => void;
}

export default function WhisperProfileView(props: Props) {
  const { profile } = props;
  const [people, setPeople] = useState<"followers" | "following" | null>(null);

  if (!profile) return <section className="panel unavailable-profile"><Shield /><h2>Profile unavailable</h2><p>Your profile could not be loaded. Try signing in again.</p><div><Link className="btn btn-primary" href="/login">Sign in</Link></div></section>;

  return <div className="profile-shell">
    <section className="profile-card panel">
      <div className="profile-cover" style={resolveMediaUrl(profile.coverImageUrl) ? { backgroundImage: `url(${resolveMediaUrl(profile.coverImageUrl)})` } : undefined} />
      <div className="profile-main">
        <span className="profile-avatar"><AvatarDisplay name={profile.displayName} avatarUrl={profile.avatarUrl} size={84} borderRadius="50%" /></span>
        <div className="profile-actions"><button className="secondary-cta" type="button" onClick={props.editProfile}>Edit profile</button><button className="icon-button" type="button" onClick={props.openSettings} aria-label="Settings"><Settings /></button></div>
        <h2>{profile?.displayName ?? "Your profile"} {profile?.verified && <Check />}</h2>
        {profile?.username && <small>@{profile.username}</small>}
        <p>{profile?.bio ?? "Add a bio to tell people about your work."}</p>
        <div className="profile-stats"><button type="button" onClick={() => setPeople("followers")} aria-haspopup="dialog"><strong>{formatCount(profile?.followerCount ?? 0)}</strong><span>Followers</span></button><button type="button" onClick={() => setPeople("following")} aria-haspopup="dialog"><strong>{formatCount(profile?.followingCount ?? 0)}</strong><span>Following</span></button></div>
        <div className="profile-ctas"><button className="gradient-cta" onClick={props.newPost} type="button"><Plus />New Post</button>{profile.creatorToolsEnabled ? <button className="secondary-cta" onClick={props.goLive} type="button"><Radio />Go Live</button> : <Link className="secondary-cta" href="/onboarding/creator"><Sparkles />Creator tools</Link>}</div>
      </div>
    </section>
    {!profile.creatorToolsEnabled && <section className="panel creator-onboarding-card"><Sparkles /><div><span className="eyebrow">Creator tools</span><h2>Ready to create more?</h2><p>Set up creator tools to host Live, manage Replies, publish Public Answers, and build your Top 8.</p></div><Link className="gradient-cta" href="/onboarding/creator">Get started</Link></section>}
    {profile.creatorToolsEnabled && <PublicTopEight creatorId={profile.id} isOwner />}
    <div className="profile-tabs" role="tablist">{(["posts", "media", "clips", "saved"] as ProfileTab[]).map((tab) => <button key={tab} role="tab" aria-selected={props.tab === tab} className={props.tab === tab ? "active" : ""} onClick={() => props.setTab(tab)} type="button">{{ posts: "Posts & Public Answers", media: "Media", clips: "Clips", saved: "Saved" }[tab]}</button>)}</div>
    {props.tab === "posts" && <PostList posts={props.posts} reposts={props.reposts} profile={profile} openLightbox={props.openLightbox} emptyAction={props.newPost} />}
    {props.tab === "media" && <MediaGrid posts={props.posts} openLightbox={props.openLightbox} />}
    {props.tab === "clips" && <ClipsGrid clips={props.clips} openLightbox={props.openLightbox} />}
    {props.tab === "saved" && <SavedContent openLightbox={props.openLightbox} />}
    {people && profile && <PeopleDialog profileId={profile.id} kind={people} close={() => setPeople(null)} openCreator={props.openCreator} toggleFollow={props.toggleFollow} notify={props.notify} />}
  </div>;
}

function Avatar({ name, size = "md" }: { name?: string | null; size?: "sm" | "md" | "lg" | "xl" }) {
  return <span className={`avatar avatar-0 avatar-${size}`} role="img" aria-label={name ? `${name} avatar` : "Profile avatar"} />;
}

function Dialog({ title, close, children, className = "" }: { title: string; close: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const prior = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key !== "Tab" || !ref.current) return;
      const controls = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), [tabindex='0']"));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); document.body.style.overflow = overflow; prior?.focus(); };
  }, [close]);
  return <div className="modal-backdrop profile-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><section ref={ref} tabIndex={-1} className={`modal profile-dialog ${className}`} role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title"><div className="modal-head"><h2 id="profile-dialog-title">{title}</h2><button className="icon-button" type="button" onClick={close} aria-label="Close"><X /></button></div>{children}</section></div>;
}

function PeopleDialog({ profileId, kind, close, openCreator, toggleFollow, notify }: { profileId: string; kind: "followers" | "following"; close: () => void; openCreator: (id: string) => void; toggleFollow: (id: string) => Promise<boolean>; notify: (value: string) => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<ProfileListPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true); setError("");
      void apiClient.get<ProfileListPageResponse>(`/api/v1/profiles/${profileId}/${kind}?q=${encodeURIComponent(query)}&limit=30`, { signal: controller.signal }).then(setPage).catch((reason) => { if (!controller.signal.aborted) setError(reason instanceof ApiError ? reason.message : "People could not be loaded"); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 180);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [kind, profileId, query, reload]);
  const loadMore = async () => {
    if (!page?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await apiClient.get<ProfileListPageResponse>(`/api/v1/profiles/${profileId}/${kind}?q=${encodeURIComponent(query)}&limit=30&cursor=${encodeURIComponent(page.nextCursor)}`);
      setPage((current) => current ? { items: [...current.items, ...next.items], nextCursor: next.nextCursor } : next);
    } catch (reason) {
      notify(reason instanceof ApiError ? reason.message : "More people could not be loaded");
    } finally {
      setLoadingMore(false);
    }
  };
  const changeFollow = async (person: ProfileListUserResponse) => {
    const changed = await toggleFollow(person.id);
    if (!changed) return;
    setPage((current) => current ? { ...current, items: current.items.map((item) => item.id === person.id ? { ...item, followedByViewer: !item.followedByViewer } : item) } : current);
    notify(person.followedByViewer ? "Unfollowed" : "Following");
  };
  return <Dialog title={kind === "followers" ? "Followers" : "Following"} close={close}><label className="people-dialog-search"><Search /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${kind}`} /></label><div className="people-dialog-list" aria-live="polite">{loading ? Array.from({ length: 4 }, (_, index) => <div className="people-skeleton" key={index} />) : error ? <Empty icon={<Shield />} title="Could not load people" body={error} action="Retry" onAction={() => setReload((value) => value + 1)} /> : page?.items.length ? <>{page.items.map((person) => <div className="people-row" key={person.id}><button type="button" onClick={() => { close(); openCreator(person.id); }}><Avatar name={person.displayName} /><span><strong>{person.displayName}{person.verified && <Check />}</strong><small>@{person.username}{person.mutualFollow ? " · Friend" : ""}</small></span></button><button type="button" className={person.followedByViewer ? "following" : "gradient-cta"} onClick={() => void changeFollow(person)}>{person.followedByViewer ? "Following" : "Follow"}</button></div>)}{page.nextCursor && <button className="secondary-cta people-load-more" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Loading…" : "Load more"}</button>}</> : <Empty icon={<Users />} title={`No ${kind}`} body={query ? "Try another search." : `No ${kind} to show yet.`} />}</div></Dialog>;
}

function SavedContent({ openLightbox }: { openLightbox: (url: string, title?: string) => void }) {
  const [kind, setKind] = useState<"bookmarks" | "liked-posts">("bookmarks");
  const [page, setPage] = useState<SavedPostsPageResponse | null>(null);
  const [creators, setCreators] = useState<Record<string, CreatorProfileResponse>>({});
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    void apiClient.get<SavedPostsPageResponse>(`/api/v1/me/${kind}?limit=20`).then((value) => {
      if (active) setPage(value);
    }).catch((reason) => {
      if (active) setError(reason instanceof ApiError ? reason.message : "Saved posts could not be loaded");
    });
    return () => { active = false; };
  }, [kind, reload]);
  useEffect(() => {
    if (!page?.items.length) return;
    let active = true;
    const creatorIds = [...new Set(page.items.map((post) => post.creatorId))];
    void Promise.all(creatorIds.map((creatorId) => apiClient.get<CreatorProfileResponse>(`/api/creators/${encodeURIComponent(creatorId)}`).catch(() => null))).then((profiles) => {
      if (!active) return;
      setCreators((current) => ({
        ...current,
        ...Object.fromEntries(profiles.filter((profile): profile is CreatorProfileResponse => Boolean(profile)).map((profile) => [profile.id, profile])),
      }));
    });
    return () => { active = false; };
  }, [page]);
  const changeKind = (value: "bookmarks" | "liked-posts") => {
    if (value === kind) return;
    setPage(null);
    setCreators({});
    setError("");
    setKind(value);
  };
  const retry = () => { setPage(null); setError(""); setReload((value) => value + 1); };
  const loadMore = async () => {
    if (!page?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const nextPage = await apiClient.get<SavedPostsPageResponse>(`/api/v1/me/${kind}?limit=20&cursor=${encodeURIComponent(page.nextCursor)}`);
      setPage({ items: [...page.items, ...nextPage.items], nextCursor: nextPage.nextCursor });
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "More saved posts could not be loaded");
    } finally {
      setLoadingMore(false);
    }
  };
  return <section className="saved-content panel">
    <div className="saved-tabs" role="tablist">
      <button role="tab" aria-selected={kind === "bookmarks"} className={kind === "bookmarks" ? "active" : ""} type="button" onClick={() => changeKind("bookmarks")}>Bookmarks</button>
      <button role="tab" aria-selected={kind === "liked-posts"} className={kind === "liked-posts" ? "active" : ""} type="button" onClick={() => changeKind("liked-posts")}>Likes</button>
    </div>
    {error ? <Empty icon={<Shield />} title="Saved posts unavailable" body={error} action="Retry" onAction={retry} /> : !page ? <div className="feed-loading" role="status">Loading saved posts…</div> : page.items.length ? <div className="saved-post-list">
      {page.items.map((post) => <SavedPostCard key={post.id} post={post} creator={creators[post.creatorId]} kind={kind} openLightbox={openLightbox} />)}
      {page.nextCursor && <button className="secondary-cta saved-post-load-more" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Loading…" : "Load more"}</button>}
    </div> : <Empty icon={kind === "bookmarks" ? <Bookmark /> : <Heart />} title={kind === "bookmarks" ? "No bookmarks yet" : "No liked posts yet"} body="Posts saved here remain private." />}
  </section>;
}

function PostList({ posts, reposts, profile, openLightbox, emptyAction }: { posts: PostResponse[]; reposts: RepostResponse[]; profile: CreatorProfileResponse | null; openLightbox: (url: string, title?: string) => void; emptyAction: () => void }) {
  const entries = [
    ...posts.map((post) => ({ kind: "post" as const, date: post.publishedAt ?? post.createdAt, post })),
    ...reposts.map((repost) => ({ kind: "repost" as const, date: repost.repostedAt, repost })),
  ].sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime());
  if (!entries.length) return <div className="profile-posts"><Empty icon={<Plus />} title="No posts yet" body="Create or repost something to share it here." action="Create post" onAction={emptyAction} /></div>;
  return <div className="profile-posts">{entries.map((entry) => entry.kind === "repost"
    ? <RepostCard key={`repost-${entry.repost.id}`} repost={entry.repost} reposter={{ id: profile?.id ?? "", displayName: profile?.displayName ?? "Member", avatarUrl: profile?.avatarUrl }} openLightbox={openLightbox} />
    : <article className="mini-post panel" key={entry.post.id}><div><Avatar name={profile?.displayName} /><span><strong>{profile?.displayName ?? "Member"}</strong><small>Public post · {new Date(entry.post.publishedAt ?? entry.post.createdAt).toLocaleDateString()}</small></span></div>{entry.post.content && <p>{entry.post.content}</p>}<PostMediaCarousel className="mini-media" mediaUrl={entry.post.mediaUrl} mediaUrls={entry.post.mediaUrls} title={entry.post.title} onOpen={(url) => openLightbox(url, entry.post.title)} /></article>)}</div>;
}

function MediaGrid({ posts, openLightbox }: { posts: PostResponse[]; openLightbox: (url: string, title?: string) => void }) {
  const media = posts.flatMap((post) => postMediaUrls(post).map((url, index) => ({ id: `${post.id}-${index}`, url, title: post.title }))).filter((item) => isRenderableMedia(item.url, getMediaType(item.url)));
  return media.length ? <SharedMediaGrid className="profile-media-grid" items={media} onOpen={(item) => { if (item.url) openLightbox(item.url, item.title); }} /> : <Empty icon={<ImageIcon />} title="No media yet" body="Photos from published posts appear here." />;
}

function ClipsGrid({ clips, openLightbox }: { clips: ClipResponse[]; openLightbox: (url: string, title?: string) => void }) {
  return clips.length ? <div className="clip-grid profile-clips">{clips.map((clip) => <button key={clip.id} type="button" onClick={() => clip.videoUrl && openLightbox(clip.videoUrl, clip.title)}><ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /><h3>{clip.title}</h3>{clip.caption && <small>{clip.caption}</small>}</button>)}</div> : <Empty icon={<Sparkles />} title="No published clips" body="Published clips appear here." />;
}

function Empty({ icon, title, body, action, onAction }: { icon: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span>{icon}</span><h2>{title}</h2><p>{body}</p>{action && <button className="gradient-cta" type="button" onClick={onAction}>{action}</button>}</div>;
}

function formatCount(value: number) { return new Intl.NumberFormat(undefined, { notation: value >= 1000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value); }
