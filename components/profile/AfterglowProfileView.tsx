"use client";

import { Bookmark, Check, ChevronDown, Heart, Image as ImageIcon, Plus, Radio, Search, Settings, Shield, Sparkles, Users, X } from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, PostResponse, ProfileListPageResponse, ProfileListUserResponse, SavedPostsPageResponse, TopEightResponse } from "@/lib/types/api";
import { moveTopEightMember, placeTopEightMember, topEightChanged } from "@/lib/profile/top-eight";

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
  clips: ClipResponse[];
  toggleFollow: (creatorId: string) => Promise<boolean>;
  openCreator: (creatorId: string) => void;
  openLightbox: (url: string, title?: string) => void;
  notify: (message: string) => void;
}

export default function AfterglowProfileView(props: Props) {
  const { profile } = props;
  const [people, setPeople] = useState<"followers" | "following" | null>(null);
  const [topEight, setTopEight] = useState<TopEightResponse | null>(null);
  const [editingTopEight, setEditingTopEight] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    void apiClient.get<TopEightResponse>(`/api/v1/profiles/${profile.id}/top-eight`).then((value) => {
      if (active) setTopEight(value);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [profile]);

  return <div className="profile-shell">
    <section className="profile-card panel">
      <div className="profile-cover" style={profile?.coverImageUrl ? { backgroundImage: `url(${profile.coverImageUrl})` } : undefined} />
      <div className="profile-main">
        <span className="profile-avatar"><Avatar name={profile?.displayName} size="xl" /></span>
        <div className="profile-actions"><button className="secondary-cta" type="button" onClick={props.editProfile}>Edit profile</button><button className="icon-button" type="button" onClick={props.openSettings} aria-label="Settings"><Settings /></button></div>
        <h2>{profile?.displayName ?? "Your profile"} {profile?.verified && <Check />}</h2>
        {profile?.username && <small>@{profile.username}</small>}
        <p>{profile?.bio ?? "Add a bio to tell people about your work."}</p>
        <div className="profile-stats"><button type="button" onClick={() => setPeople("followers")} aria-haspopup="dialog"><strong>{formatCount(profile?.followerCount ?? 0)}</strong><span>Followers</span></button><button type="button" onClick={() => setPeople("following")} aria-haspopup="dialog"><strong>{formatCount(profile?.followingCount ?? 0)}</strong><span>Following</span></button></div>
        <div className="profile-ctas"><button className="gradient-cta" onClick={props.newPost} type="button"><Plus />New post</button><button className="secondary-cta" onClick={props.goLive} type="button"><Radio />Go Live</button></div>
      </div>
    </section>
    <TopEightPanel data={topEight} edit={() => setEditingTopEight(true)} openCreator={props.openCreator} />
    <div className="profile-tabs" role="tablist">{(["posts", "media", "clips", "saved"] as ProfileTab[]).map((tab) => <button key={tab} role="tab" aria-selected={props.tab === tab} className={props.tab === tab ? "active" : ""} onClick={() => props.setTab(tab)} type="button">{{ posts: "Posts & Public Answers", media: "Media", clips: "Clips", saved: "Saved" }[tab]}</button>)}</div>
    {props.tab === "posts" && <PostList posts={props.posts} profile={profile} openLightbox={props.openLightbox} emptyAction={props.newPost} />}
    {props.tab === "media" && <MediaGrid posts={props.posts} openLightbox={props.openLightbox} />}
    {props.tab === "clips" && <ClipsGrid clips={props.clips} openLightbox={props.openLightbox} />}
    {props.tab === "saved" && <SavedContent openLightbox={props.openLightbox} />}
    {people && profile && <PeopleDialog profileId={profile.id} kind={people} close={() => setPeople(null)} openCreator={props.openCreator} toggleFollow={props.toggleFollow} notify={props.notify} />}
    {editingTopEight && topEight && profile && <TopEightDialog ownerProfileId={profile.id} initial={topEight} close={() => setEditingTopEight(false)} save={(value) => { setTopEight(value); setEditingTopEight(false); }} notify={props.notify} />}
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
  return <Dialog title={kind === "followers" ? "Followers" : "Following"} close={close}><label className="people-dialog-search"><Search /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${kind}`} /></label><div className="people-dialog-list" aria-live="polite">{loading ? Array.from({ length: 4 }, (_, index) => <div className="people-skeleton" key={index} />) : error ? <Empty icon={<Shield />} title="Could not load people" body={error} action="Retry" onAction={() => setReload((value) => value + 1)} /> : page?.items.length ? <>{page.items.map((person) => <div className="people-row" key={person.id}><button type="button" onClick={() => { close(); openCreator(person.id); }}><Avatar name={person.displayName} /><span><strong>{person.displayName}{person.verified && <Check />}</strong><small>@{person.username}{person.mutualFollow ? " · Mutual" : ""}</small></span></button><button type="button" className={person.followedByViewer ? "following" : "gradient-cta"} onClick={() => void changeFollow(person)}>{person.followedByViewer ? "Following" : "Follow"}</button></div>)}{page.nextCursor && <button className="secondary-cta people-load-more" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Loading…" : "Load more"}</button>}</> : <Empty icon={<Users />} title={`No ${kind}`} body={query ? "Try another search." : `No ${kind} to show yet.`} />}</div></Dialog>;
}

function TopEightPanel({ data, edit, openCreator }: { data: TopEightResponse | null; edit: () => void; openCreator: (id: string) => void }) {
  return <section className="top-eight-panel panel"><div className="section-title"><div><Sparkles /><h2>Top 8</h2></div><button type="button" onClick={edit}>{data?.members.length ? "Edit Top 8" : "Add people"}</button></div>{data?.members.length ? <div className="top-eight-grid">{data.members.map((member) => <button className="top-eight-card" type="button" key={member.user.id} onClick={() => openCreator(member.user.id)}><Avatar name={member.user.displayName} size="lg" /><strong>{member.user.displayName}{member.user.verified && <Check />}</strong><small>@{member.user.username}</small>{member.user.followedByViewer && <span>Following</span>}</button>)}</div> : <div className="top-eight-empty"><p>Choose the people you want to feature.</p><button className="secondary-cta" type="button" onClick={edit}>Add people</button></div>}</section>;
}

function TopEightDialog({ ownerProfileId, initial, close, save, notify }: { ownerProfileId: string; initial: TopEightResponse; close: () => void; save: (value: TopEightResponse) => void; notify: (value: string) => void }) {
  const [selected, setSelected] = useState(initial.members.map((member) => member.user));
  const [candidates, setCandidates] = useState<ProfileListUserResponse[]>([]);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"search" | "following" | "followers">("search");
  const [saving, setSaving] = useState(false);
  const dirty = topEightChanged(initial.members.map((member) => member.user.id), selected.map((item) => item.id));
  useEffect(() => { const controller = new AbortController(); const path = source === "search" ? `/api/v1/me/top-eight/candidates?q=${encodeURIComponent(query)}&limit=50` : `/api/v1/profiles/${ownerProfileId}/${source}?q=${encodeURIComponent(query)}&limit=50`; void apiClient.get<ProfileListPageResponse>(path, { signal: controller.signal }).then((page) => setCandidates(page.items)).catch(() => setCandidates([])); return () => controller.abort(); }, [ownerProfileId, query, source]);
  const attemptClose = () => { if (!dirty || window.confirm("Discard your unsaved Top 8 changes?")) close(); };
  const move = (index: number, offset: -1 | 1) => setSelected((items) => moveTopEightMember(items, index, offset));
  const submit = async () => { setSaving(true); try { save(await apiClient.put<TopEightResponse>("/api/v1/me/top-eight", { version: initial.version, creatorIds: selected.map((item) => item.id) })); notify("Top 8 saved"); } catch (reason) { notify(reason instanceof ApiError ? reason.message : "Top 8 could not be saved"); } finally { setSaving(false); } };
  return <Dialog title="Edit Top 8" close={attemptClose} className="top-eight-dialog"><div className="top-eight-selected">{selected.map((person, index) => <div className="top-eight-edit-row" key={person.id} draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { const from = Number(event.dataTransfer.getData("text/plain")); setSelected((items) => placeTopEightMember(items, from, index)); }}><span>{index + 1}</span><Avatar name={person.displayName} size="sm" /><strong>{person.displayName}</strong><button className="icon-button move-up" type="button" aria-label={`Move ${person.displayName} up`} disabled={index === 0} onClick={() => move(index, -1)}><ChevronDown /></button><button className="icon-button" type="button" aria-label={`Move ${person.displayName} down`} disabled={index === selected.length - 1} onClick={() => move(index, 1)}><ChevronDown /></button><button className="icon-button" type="button" aria-label={`Remove ${person.displayName}`} onClick={() => setSelected((items) => items.filter((item) => item.id !== person.id))}><X /></button></div>)}</div><div className="top-eight-source-tabs" role="tablist" aria-label="People source"><button type="button" role="tab" aria-selected={source === "search"} className={source === "search" ? "active" : ""} onClick={() => setSource("search")}>Search</button><button type="button" role="tab" aria-selected={source === "following"} className={source === "following" ? "active" : ""} onClick={() => setSource("following")}>Following</button><button type="button" role="tab" aria-selected={source === "followers"} className={source === "followers" ? "active" : ""} onClick={() => setSource("followers")}>Followers</button></div><label className="people-dialog-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people" /></label><div className="top-eight-candidates">{candidates.filter((candidate) => !selected.some((item) => item.id === candidate.id)).map((candidate) => <button type="button" key={candidate.id} disabled={selected.length >= 8} onClick={() => setSelected((items) => [...items, candidate])}><Avatar name={candidate.displayName} size="sm" /><span><strong>{candidate.displayName}</strong><small>@{candidate.username}</small></span><Plus /></button>)}</div><div className="modal-footer"><button className="secondary-cta" type="button" onClick={attemptClose}>Cancel</button><button className="gradient-cta" type="button" onClick={() => void submit()} disabled={!dirty || saving}>{saving ? "Saving…" : "Save Top 8"}</button></div></Dialog>;
}

function SavedContent({ openLightbox }: { openLightbox: (url: string, title?: string) => void }) {
  const [kind, setKind] = useState<"bookmarks" | "liked-posts">("bookmarks");
  const [page, setPage] = useState<SavedPostsPageResponse | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => { let active = true; void apiClient.get<SavedPostsPageResponse>(`/api/v1/me/${kind}`).then((value) => { if (active) setPage(value); }).catch((reason) => { if (active) setError(reason instanceof ApiError ? reason.message : "Saved posts could not be loaded"); }); return () => { active = false; }; }, [kind, reload]);
  const changeKind = (value: "bookmarks" | "liked-posts") => { setPage(null); setError(""); setKind(value); };
  const retry = () => { setPage(null); setError(""); setReload((value) => value + 1); };
  return <section className="saved-content panel"><div className="saved-tabs" role="tablist"><button role="tab" aria-selected={kind === "bookmarks"} className={kind === "bookmarks" ? "active" : ""} type="button" onClick={() => changeKind("bookmarks")}>Bookmarks</button><button role="tab" aria-selected={kind === "liked-posts"} className={kind === "liked-posts" ? "active" : ""} type="button" onClick={() => changeKind("liked-posts")}>Likes</button></div>{error ? <Empty icon={<Shield />} title="Saved posts unavailable" body={error} action="Retry" onAction={retry} /> : !page ? <div className="feed-loading" role="status">Loading saved posts…</div> : page.items.length ? <div className="profile-posts">{page.items.map((post) => <article className="mini-post" key={post.id}><h3>{post.title}</h3><p>{post.content}</p>{post.mediaUrl && <button type="button" className="secondary-cta" onClick={() => openLightbox(post.mediaUrl!, post.title)}>Open media</button>}</article>)}</div> : <Empty icon={kind === "bookmarks" ? <Bookmark /> : <Heart />} title={kind === "bookmarks" ? "No bookmarks yet" : "No liked posts yet"} body="Posts saved here remain private." />}</section>;
}

function PostList({ posts, profile, openLightbox, emptyAction }: { posts: PostResponse[]; profile: CreatorProfileResponse | null; openLightbox: (url: string, title?: string) => void; emptyAction: () => void }) {
  return <div className="profile-posts">{posts.length ? posts.map((post) => <article className="mini-post panel" key={post.id}><div><Avatar name={profile?.displayName} /><span><strong>{profile?.displayName ?? "Creator"}</strong><small>Public post · {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</small></span></div><p>{post.content}</p>{post.mediaUrl && (isVideo(post.mediaUrl) ? <video className="mini-video" src={post.mediaUrl} controls preload="metadata" /> : <button type="button" className="profile-image-button" onClick={() => openLightbox(post.mediaUrl!, post.title)}><img src={post.mediaUrl} alt={post.title} /></button>)}</article>) : <Empty icon={<Plus />} title="No posts yet" body="Create your first post to share it here." action="Create post" onAction={emptyAction} />}</div>;
}

function MediaGrid({ posts, openLightbox }: { posts: PostResponse[]; openLightbox: (url: string, title?: string) => void }) {
  const media = posts.filter((post) => post.mediaUrl);
  return media.length ? <div className="media-grid">{media.map((post) => isVideo(post.mediaUrl!) ? <video key={post.id} className="media-video" src={post.mediaUrl!} controls preload="metadata" /> : <button key={post.id} type="button" className="profile-media-button" onClick={() => openLightbox(post.mediaUrl!, post.title)}><img className="profile-media-image" src={post.mediaUrl!} alt={post.title} /></button>)}</div> : <Empty icon={<ImageIcon />} title="No media yet" body="Photos and videos from published posts appear here." />;
}

function ClipsGrid({ clips, openLightbox }: { clips: ClipResponse[]; openLightbox: (url: string, title?: string) => void }) {
  return clips.length ? <div className="clip-grid profile-clips">{clips.map((clip) => <button key={clip.id} type="button" onClick={() => clip.videoUrl && openLightbox(clip.videoUrl, clip.title)}>{clip.thumbnailUrl && <img src={clip.thumbnailUrl} alt="" loading="lazy" />}<h3>{clip.title}</h3>{clip.caption && <small>{clip.caption}</small>}</button>)}</div> : <Empty icon={<Sparkles />} title="No published clips" body="Published clips appear here." />;
}

function Empty({ icon, title, body, action, onAction }: { icon: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span>{icon}</span><h2>{title}</h2><p>{body}</p>{action && <button className="gradient-cta" type="button" onClick={onAction}>{action}</button>}</div>;
}

function isVideo(url: string) { return /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url); }
function formatCount(value: number) { return new Intl.NumberFormat(undefined, { notation: value >= 1000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value); }
