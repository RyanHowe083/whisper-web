"use client";

import {
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  CircleUserRound,
  Clapperboard,
  Compass,
  Ellipsis,
  EyeOff,
  Film,
  Flag,
  Globe2,
  Heart,
  Home,
  Image as ImageIcon,
  Inbox,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat2,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, CreatorSearchResponse, DirectMessageResponse, LiveSessionResponse, NotificationResponse, PostResponse, ReplyResponse } from "@/lib/types/api";
import type { Audience, InboxTab, Modal, View } from "@/lib/ui-types";

interface PostInteractionResponse {
  postId: string;
  liked: boolean;
  bookmarked: boolean;
  reposted: boolean;
  likeCount: number;
  repostCount: number;
}

function Avatar({ index = 0, size = "md", label }: { index?: number; size?: "sm" | "md" | "lg" | "xl"; label?: string }) {
  return <span className={`avatar avatar-${index} avatar-${size}`} role={label ? "img" : undefined} aria-label={label} />;
}

function Thumb({ index = 0, className = "", children }: { index?: number; className?: string; children?: ReactNode }) {
  return <div className={`thumb thumb-${index} ${className}`}>{children}</div>;
}

function IconButton({ label, children, onClick, className = "", pressed }: { label: string; children: ReactNode; onClick?: () => void; className?: string; pressed?: boolean }) {
  return (
    <button className={`icon-button ${className}`} onClick={onClick} aria-label={label} aria-pressed={pressed} type="button">
      {children}
    </button>
  );
}

function SectionTitle({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="section-title">
      <div>{icon}<h2>{title}</h2></div>
      {action}
    </div>
  );
}

function NavButton({ view, active, icon, label, onClick, badge }: { view: View; active: boolean; icon: ReactNode; label: string; onClick: (view: View) => void; badge?: boolean }) {
  return (
    <button className={`nav-button ${active ? "active" : ""}`} onClick={() => onClick(view)} aria-current={active ? "page" : undefined} type="button">
      <span className="nav-icon">{icon}{badge && <i />}</span><span>{label}</span>
    </button>
  );
}

export default function WhisperApp() {
  const [view, setView] = useState<View>("home");
  const [modal, setModal] = useState<Modal>(null);
  const [feedTab, setFeedTab] = useState<"for-you" | "following">("for-you");
  const [postDraft, setPostDraft] = useState("");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [playing, setPlaying] = useState<number | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [inboxTab, setInboxTab] = useState<InboxTab>("activity");
  const [selectedReplyIndex, setSelectedReplyIndex] = useState(0);
  const [selectedDirectMessageId, setSelectedDirectMessageId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<"posts" | "media" | "clips">("posts");
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [threadPost, setThreadPost] = useState<PostResponse | null>(null);
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [creatorDirectory, setCreatorDirectory] = useState<CreatorSearchResponse[]>([]);
  const [postMedia, setPostMedia] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [privateReplies, setPrivateReplies] = useState<ReplyResponse[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessageResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSessionResponse[]>([]);
  const [publishedClips, setPublishedClips] = useState<ClipResponse[]>([]);
  const [lightbox, setLightbox] = useState<{ url: string; title?: string } | null>(null);
  const [selectedNotification, setSelectedNotification] = useState<{ title: string; body: string; kind: "activity" | "system" } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedView = params.get("view");
    if (requestedView === "home" || requestedView === "explore" || requestedView === "clips" || requestedView === "inbox" || requestedView === "profile") setView(requestedView);
    const requestedInboxTab = params.get("tab");
    if (requestedInboxTab === "activity" || requestedInboxTab === "messages" || requestedInboxTab === "private" || requestedInboxTab === "system") setInboxTab(requestedInboxTab);
    if (params.get("compose") === "1") setModal("create");
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [directory, activeLive] = await Promise.all([
          apiClient.get<CreatorSearchResponse[]>("/api/creators/search"),
          apiClient.get<LiveSessionResponse[]>("/api/live/active"),
        ]);
        setCreatorDirectory(directory);
        setLiveSessions(activeLive);
        setFollowed(new Set(directory.filter((creator) => creator.followedByCurrentUser).map((creator) => creator.creatorId)));
        const [ownProfile, ownPosts, justForYou, activity, messages] = await Promise.all([
          apiClient.get<CreatorProfileResponse>("/api/creator/profile"),
          apiClient.get<PostResponse[]>("/api/creator/posts"),
          apiClient.get<ReplyResponse[]>("/api/v1/inbox/just-for-you"),
          apiClient.get<NotificationResponse[]>("/api/fan/notifications"),
          apiClient.get<DirectMessageResponse[]>("/api/messages/all"),
        ]);
        setProfile(ownProfile);
        const publishedPosts = ownPosts
          .filter((post) => post.published)
          .sort((a, b) => new Date(b.publishedAt ?? b.createdAt).getTime() - new Date(a.publishedAt ?? a.createdAt).getTime());
        setPosts(publishedPosts);
        setCreatorDirectory(directory.filter((creator) => creator.creatorId !== ownProfile.id));
        setPublishedClips(await apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(ownProfile.id)}/clips`));
        setPrivateReplies(justForYou);
        setNotifications(activity);
        setDirectMessages(messages);
        setSelectedDirectMessageId((current) => current ?? messages[0]?.id ?? null);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) setToast(errorMessage(error));
      }
    };
    void load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentTitle = useMemo(() => ({ home: "Home", explore: "Explore", clips: "Clips", inbox: "Inbox", profile: "Profile" })[view], [view]);

  function navigate(next: View) {
    setView(next);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function errorMessage(error: unknown) {
    return error instanceof ApiError ? error.message : "The backend could not complete that action";
  }

  async function openCreatorProfile(creatorId: string) {
    window.location.assign(`/c/${encodeURIComponent(creatorId)}`);
  }

  function openLightbox(url: string, title?: string) {
    setLightbox({ url, title });
    setModal("lightbox");
  }

  async function openNotification(item: NotificationResponse) {
    if (item.relatedEntityType === "DIRECT_MESSAGE" && item.relatedEntityId) {
      let messages = directMessages;
      if (!messages.some((message) => message.id === item.relatedEntityId)) {
        try {
          messages = await apiClient.get<DirectMessageResponse[]>("/api/messages/all");
          setDirectMessages(messages);
        } catch (error) {
          setToast(errorMessage(error));
          return;
        }
      }
      const index = messages.findIndex((message) => message.id === item.relatedEntityId);
      if (index < 0) {
        setToast("That direct message is no longer available");
        return;
      }
      setSelectedDirectMessageId(item.relatedEntityId);
      setInboxTab("messages");
      navigate("inbox");
    } else {
      setSelectedNotification({ title: item.title, body: item.body ?? "", kind: "activity" });
      setModal("inbox-item");
    }
    if (!item.read) {
      void apiClient.post(`/api/fan/notifications/${item.id}/read`).then(() => {
        setNotifications((current) => current.map((notification) => notification.id === item.id ? { ...notification, read: true } : notification));
      }).catch(() => {});
    }
  }

  function openLiveStudio() {
    window.location.assign("/creator/live");
  }

  async function publishPost() {
    if (!postDraft.trim()) return setToast("Add something to your post first");
    setBusy(true);
    try {
      const post = await apiClient.post<PostResponse>("/api/creator/posts", {
        title: postDraft.trim().slice(0, 80),
        content: postDraft.trim(),
      });
      if (postMedia) await apiClient.upload<{ publicUrl: string }>(`/api/creator/posts/${post.id}/media`, postMedia);
      const published = await apiClient.patch<PostResponse>(`/api/creator/posts/${post.id}/publish`);
      setPosts((current) => [published, ...current.filter((item) => item.id !== published.id)]);
      setPostDraft("");
      setPostMedia(null);
      setModal(null);
      setToast("Post published");
      navigate("home");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggleFollow(creatorId: string) {
    try {
      if (followed.has(creatorId)) await apiClient.delete<void>(`/api/fan/creators/${creatorId}/follow`);
      else await apiClient.post(`/api/fan/creators/${creatorId}/follow`);
      setFollowed((current) => {
        const next = new Set(current);
        if (next.has(creatorId)) next.delete(creatorId); else next.add(creatorId);
        return next;
      });
    } catch (error) {
      setToast(errorMessage(error));
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("home")} aria-label="Afterglow home" type="button">afterglow<span>✦</span></button>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <NavButton view="home" active={view === "home"} icon={<Home />} label="Home" onClick={navigate} />
          <NavButton view="explore" active={view === "explore"} icon={<Compass />} label="Explore" onClick={navigate} />
          <NavButton view="clips" active={view === "clips"} icon={<Clapperboard />} label="Clips" onClick={navigate} />
          <NavButton view="inbox" active={view === "inbox"} icon={<Inbox />} label="Inbox" onClick={navigate} badge />
          <NavButton view="profile" active={view === "profile"} icon={<CircleUserRound />} label="Profile" onClick={navigate} />
        </nav>
        <div className="top-actions">
          <label className="search-shell">
            <Search aria-hidden="true" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") navigate("explore"); }} placeholder="Search" aria-label="Search Afterglow" />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X /></button>}
          </label>
          <IconButton label="Notifications" className="notification-button" onClick={() => { navigate("inbox"); setInboxTab("activity"); }}><Bell /><i /></IconButton>
          <button className="top-avatar" onClick={() => navigate("profile")} aria-label="Open profile" type="button"><Avatar index={0} size="md" /></button>
        </div>
      </header>

      <header className="mobile-topbar">
        <button className="brand" onClick={() => navigate("home")} type="button">afterglow<span>✦</span></button>
        <div>
          <IconButton label="Create post" onClick={() => setModal("create")}><Plus /></IconButton>
          <IconButton label="Notifications" className="notification-button" onClick={() => navigate("inbox")}><Bell /><i /></IconButton>
        </div>
      </header>

      {view === "home" ? (
        <div className="home-grid">
          <aside className="left-rail"><LiveRail sessions={liveSessions} directory={creatorDirectory} onGoLive={openLiveStudio} /></aside>
          <main className="main-feed" id="main-content">
            <MobileLive sessions={liveSessions} directory={creatorDirectory} onGoLive={openLiveStudio} />
            <div className="feed-heading">
              <div className="tabs" role="tablist" aria-label="Home feed">
                <button className={feedTab === "for-you" ? "active" : ""} role="tab" aria-selected={feedTab === "for-you"} onClick={() => setFeedTab("for-you")} type="button">For You</button>
                <button className={feedTab === "following" ? "active" : ""} role="tab" aria-selected={feedTab === "following"} onClick={() => setFeedTab("following")} type="button">Following</button>
              </div>
              <IconButton label="Feed controls"><SlidersHorizontal /></IconButton>
            </div>
            <button className="quick-composer" onClick={() => setModal("create")} type="button">
              <Avatar index={0} size="md" />
              <span>Share a moment...</span>
              <ImageIcon />
            </button>
            {feedTab === "following" && followed.size === 0 ? (
              <EmptyState icon={<UserPlus />} title="Your following feed is quiet" body="Follow a few creators to make this space yours." action="Explore creators" onAction={() => navigate("explore")} />
            ) : posts.length === 0 ? (
              <EmptyState icon={<Plus />} title="No posts yet" body="Create your first post to share it here." action="Create post" onAction={() => setModal("create")} />
            ) : (
              <div className="feed-post-list">
                {posts.map((post) => <PostCard key={post.id} post={post} creatorName={profile?.displayName ?? "Creator"} onMedia={() => post.mediaUrl && openLightbox(post.mediaUrl, post.title)} onThread={() => { setThreadPost(post); setModal("thread"); }} notify={setToast} />)}
              </div>
            )}
          </main>
          <aside className="right-rail"><DiscoveryRail navigate={navigate} followed={followed} toggleFollow={toggleFollow} directory={creatorDirectory} openCreator={openCreatorProfile} clips={publishedClips} /></aside>
        </div>
      ) : (
        <main className="page-shell" id="main-content">
          <PageHeader title={currentTitle} subtitle={{ explore: "Find the people and moments shaping tonight.", clips: "Small moments worth replaying.", inbox: "Everything people sent your way.", profile: "Your corner of Afterglow.", home: "" }[view]} onCreate={() => setModal("create")} />
          {view === "explore" && <ExploreView query={search} setQuery={setSearch} followed={followed} toggleFollow={toggleFollow} navigate={navigate} directory={creatorDirectory} openCreator={openCreatorProfile} liveSessions={liveSessions} />}
          {view === "clips" && <ClipsView clips={publishedClips} playing={playing} setPlaying={setPlaying} openEditor={() => window.location.assign("/host/clips")} openLightbox={openLightbox} />}
          {view === "inbox" && <InboxView tab={inboxTab} setTab={setInboxTab} selectedReply={selectedReplyIndex} setSelectedReply={setSelectedReplyIndex} selectedMessageId={selectedDirectMessageId} setSelectedMessageId={setSelectedDirectMessageId} openAnswer={() => setModal("public-answer")} notify={setToast} replies={privateReplies} messages={directMessages} setMessages={setDirectMessages} notifications={notifications} openNotification={openNotification} creatorId={profile?.id ?? null} />}
          {view === "profile" && <ProfileView tab={profileTab} setTab={setProfileTab} openSettings={() => window.location.assign("/creator/profile")} editProfile={() => setModal("edit-profile")} newPost={() => setModal("create")} goLive={openLiveStudio} profile={profile} posts={posts} clips={publishedClips} followingCreators={creatorDirectory.filter((creator) => followed.has(creator.creatorId))} toggleFollow={toggleFollow} openCreator={openCreatorProfile} openLightbox={openLightbox} />}
        </main>
      )}

      <button className="floating-create" onClick={() => setModal("create")} aria-label="Create" type="button"><Plus /></button>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavButton view="home" active={view === "home"} icon={<Home />} label="Home" onClick={navigate} />
        <NavButton view="explore" active={view === "explore"} icon={<Compass />} label="Explore" onClick={navigate} />
        <NavButton view="clips" active={view === "clips"} icon={<Clapperboard />} label="Clips" onClick={navigate} />
        <NavButton view="inbox" active={view === "inbox"} icon={<Inbox />} label="Inbox" onClick={navigate} badge />
        <NavButton view="profile" active={view === "profile"} icon={<CircleUserRound />} label="Profile" onClick={navigate} />
      </nav>

      {modal && <ModalLayer modal={modal} close={() => setModal(null)} postDraft={postDraft} setPostDraft={setPostDraft} publishPost={() => void publishPost()} notify={setToast} selectedReply={privateReplies[selectedReplyIndex] ?? null} media={postMedia} setMedia={setPostMedia} busy={busy} profile={profile} setProfile={setProfile} threadPost={threadPost} lightbox={lightbox} selectedNotification={selectedNotification} />}
      {toast && <div className="toast" role="status"><Check />{toast}</div>}
    </div>
  );
}

function LiveRail({ sessions, directory, onGoLive }: { sessions: LiveSessionResponse[]; directory: CreatorSearchResponse[]; onGoLive: () => void }) {
  return (
    <div className="rail-card live-rail-card">
      <SectionTitle icon={<Radio />} title="Live Now" />
      <div className="live-list">
        {sessions.length === 0 && <p className="quiet-copy">No broadcasts are live right now.</p>}
        {sessions.map((session, index) => (
          <button className="live-item" key={session.id} onClick={() => window.location.assign(`/live/${session.id}`)} type="button">
            <Thumb index={index % 6}><span className="live-label">LIVE</span></Thumb>
            <span><strong>{creatorDisplayName(session.creatorId, directory)}</strong><small>{session.title}</small>{session.description && <em>{session.description}</em>}</span>
          </button>
        ))}
      </div>
      <button className="secondary-cta live-cta" onClick={onGoLive} type="button"><Radio /> Go Live</button>
    </div>
  );
}

function MobileLive({ sessions, directory, onGoLive }: { sessions: LiveSessionResponse[]; directory: CreatorSearchResponse[]; onGoLive: () => void }) {
  return (
    <section className="mobile-live">
      <SectionTitle icon={<Radio />} title="Live Now" action={<button type="button" onClick={onGoLive}>Go live</button>} />
      <div className="mobile-live-scroll">
        {sessions.length === 0 && <span className="quiet-copy">No live broadcasts</span>}
        {sessions.map((session, index) => <button key={session.id} type="button" onClick={() => window.location.assign(`/live/${session.id}`)}><span className="live-ring"><Avatar index={index} size="lg" /></span><strong>{creatorDisplayName(session.creatorId, directory)}</strong><small>{session.title}</small></button>)}
      </div>
    </section>
  );
}

function DiscoveryRail({ navigate, followed, toggleFollow, directory, openCreator, clips }: { navigate: (view: View) => void; followed: Set<string>; toggleFollow: (creatorId: string) => void; directory: CreatorSearchResponse[]; openCreator: (creatorId: string) => void; clips: ClipResponse[] }) {
  return (
    <div className="rail-card discovery-rail">
      <SectionTitle icon={<Clapperboard />} title="Clips" action={<button type="button" onClick={() => navigate("clips")}>View all</button>} />
      <div className="rail-clips">
        {clips.length === 0 && <p className="quiet-copy">No published clips yet.</p>}
        {clips.slice(0, 3).map((clip, index) => (
          <button key={clip.id} className="rail-clip" type="button" onClick={() => clip.videoUrl && window.location.assign(`/clips/${clip.id}`)}>
            <Thumb index={index % 6}>{clip.thumbnailUrl ? <img src={clip.thumbnailUrl} alt="" loading="lazy" /> : <span><Play /></span>}</Thumb>
            <span><strong>{clip.title}</strong><small>{clip.caption ?? "Published clip"}</small></span>
          </button>
        ))}
      </div>
      <div className="rail-divider" />
      <SectionTitle icon={<Users />} title="Discover creators" action={<button type="button" onClick={() => navigate("explore")}>View all</button>} />
      <div className="creator-list">
        {directory.length === 0 && <p className="quiet-copy">No creators are available yet.</p>}
        {directory.map((creator, index) => <div className="creator-row" key={creator.creatorId}><button type="button" className="creator-row-open" onClick={() => openCreator(creator.creatorId)}><Avatar index={index} size="md" /><span><strong>{creator.displayName} <Check /></strong><small>{creator.bio}</small></span></button><button className={followed.has(creator.creatorId) ? "following" : ""} onClick={() => toggleFollow(creator.creatorId)} type="button">{followed.has(creator.creatorId) ? "Following" : "Follow"}</button></div>)}
      </div>
      <button className="muted-cta" onClick={() => navigate("explore")} type="button">Find more creators</button>
    </div>
  );
}

function PostCard({ post, creatorName, onMedia, onThread, notify }: { post: PostResponse; creatorName: string; onMedia: () => void; onThread: () => void; notify: (text: string) => void }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [repostCount, setRepostCount] = useState(0);
  const [replyCount, setReplyCount] = useState(0);
  const [reply, setReply] = useState("");
  const [audience, setAudience] = useState<Audience>("public");
  const [anonymous, setAnonymous] = useState(false);
  const [allowPublicAnswer, setAllowPublicAnswer] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [replying, setReplying] = useState(false);
  const isVideo = Boolean(post.mediaUrl?.match(/\.(mp4|webm|mov|ogg)(\?|$)/i));

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<PostInteractionResponse>(`/api/v1/posts/${post.id}/interactions`),
      apiClient.get<ReplyResponse[]>(`/api/v1/posts/${post.id}/replies`),
    ]).then(([interaction, replies]) => {
      if (!active) return;
      setLiked(interaction.liked);
      setSaved(interaction.bookmarked);
      setReposted(interaction.reposted);
      setLikeCount(interaction.likeCount);
      setRepostCount(interaction.repostCount);
      setReplyCount(replies.length);
    }).catch(() => {});
    return () => { active = false; };
  }, [post.id]);

  const toggleInteraction = async (type: "likes" | "bookmarks" | "reposts", enabled: boolean) => {
    try {
      const path = `/api/v1/posts/${post.id}/${type}`;
      const interaction = enabled ? await apiClient.delete<PostInteractionResponse>(path) : await apiClient.post<PostInteractionResponse>(path);
      setLiked(interaction.liked);
      setSaved(interaction.bookmarked);
      setReposted(interaction.reposted);
      setLikeCount(interaction.likeCount);
      setRepostCount(interaction.repostCount);
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "The interaction could not be saved");
    }
  };

  const submitReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!reply.trim()) return;
    setReplying(true);
    try {
      await apiClient.post<ReplyResponse>(`/api/v1/posts/${post.id}/replies`, {
        text: reply.trim(),
        visibility: audience === "public" ? "PUBLIC" : "CREATOR_ONLY",
        anonymousToCreator: audience === "private" && anonymous,
        allowPublicAnswer: audience === "private" && allowPublicAnswer,
      });
      if (audience === "public") setReplyCount((count) => count + 1);
      setReply("");
      notify(audience === "public" ? "Reply published" : `Sent privately to ${creatorName}`);
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "The reply could not be sent");
    } finally {
      setReplying(false);
    }
  };

  return (
    <article className="post-card">
      <header className="post-author">
        <button type="button" className="author-button"><span className="avatar-ring"><Avatar index={0} size="lg" /></span><span><strong>{creatorName} <Check /></strong><small>{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()} · <Globe2 /></small></span></button>
        <div className="post-menu-wrap">
          <IconButton label="More post options" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal /></IconButton>
          {menuOpen && <div className="post-menu"><button type="button" onClick={() => notify("Post muted")}><EyeOff />Mute {creatorName}</button><button type="button" onClick={() => notify(`${creatorName} blocked`)}><Shield />Block {creatorName}</button><button className="danger" type="button" onClick={() => notify("Report received")}><Flag />Report post</button></div>}
        </div>
      </header>
      <button className="post-copy" type="button" onClick={onThread}>{post.content}</button>
      {post.mediaUrl && (isVideo ? <video className="hero-video" src={post.mediaUrl} controls preload="metadata" /> : <button className="hero-photo" type="button" onClick={onMedia} aria-label="Open post media" style={{ backgroundImage: `url("${encodeURI(post.mediaUrl)}")` }}><span className="photo-overlay">Open image</span></button>)}
      <div className="post-actions">
        <button type="button" className={liked ? "liked" : ""} onClick={() => void toggleInteraction("likes", liked)} aria-pressed={liked}><Heart /> <span>{formatCount(likeCount)}</span></button>
        <button type="button" onClick={onThread}><MessageCircle /> <span>{formatCount(replyCount)}</span></button>
        <button type="button" className={reposted ? "reposted" : ""} onClick={() => void toggleInteraction("reposts", reposted)} aria-pressed={reposted}><Repeat2 /> <span>{formatCount(repostCount)}</span></button>
        <button type="button" className={saved ? "saved" : ""} onClick={() => void toggleInteraction("bookmarks", saved)} aria-label="Save post" aria-pressed={saved}><Bookmark /></button>
        <button type="button" className="share-action" onClick={() => notify("Share link copied")} aria-label="Share post"><Share2 /></button>
      </div>
      <form className="reply-composer" onSubmit={submitReply}>
        <div className="reply-input-row"><Avatar index={0} size="md" /><label><span className="sr-only">Reply to {creatorName}</span><textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Reply to ${creatorName}...`} rows={2} /></label></div>
        <fieldset className="audience-fieldset">
          <legend>Who can see this reply?</legend>
          <button type="button" className={audience === "public" ? "selected" : ""} onClick={() => setAudience("public")} role="radio" aria-checked={audience === "public"}><Globe2 /><span><strong>Public</strong><small>Everyone can see</small></span><i /></button>
          <button type="button" className={audience === "private" ? "selected" : ""} onClick={() => setAudience("private")} role="radio" aria-checked={audience === "private"}><Lock /><span><strong>Just {creatorName}</strong><small>Only the creator sees it</small></span><i /></button>
        </fieldset>
        {audience === "private" && <div className="private-options"><label><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />Send anonymously</label><label><input type="checkbox" checked={allowPublicAnswer} onChange={(e) => setAllowPublicAnswer(e.target.checked)} />Allow an anonymous Public Answer</label></div>}
        <div className="composer-tools"><div><IconButton label="Add photo"><ImageIcon /></IconButton><button type="button" className="gif-button" aria-label="Add GIF">GIF</button><IconButton label="Add emoji"><Smile /></IconButton></div><button className="gradient-cta" type="submit" disabled={!reply.trim() || replying}>{replying ? "Sending…" : "Reply"}</button></div>
      </form>
    </article>
  );
}

function PageHeader({ title, subtitle, onCreate }: { title: string; subtitle: string; onCreate: () => void }) {
  return <div className="page-header"><div><span className="eyebrow">Afterglow</span><h1>{title}</h1><p>{subtitle}</p></div><button className="gradient-cta" type="button" onClick={onCreate}><Plus /> Create</button></div>;
}

function ExploreView({ query, setQuery, followed, toggleFollow, navigate, directory, openCreator, liveSessions }: { query: string; setQuery: (v: string) => void; followed: Set<string>; toggleFollow: (creatorId: string) => void; navigate: (v: View) => void; directory: CreatorSearchResponse[]; openCreator: (creatorId: string) => void; liveSessions: LiveSessionResponse[] }) {
  const filtered = directory.filter((creator) => `${creator.displayName} ${creator.bio ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="content-stack">
      <label className="explore-search"><Search /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search creators, moments, or topics" /></label>
      <section className="panel"><SectionTitle icon={<Sparkles />} title="Creators for you" />{filtered.length ? <div className="creator-cards">{filtered.map((creator, index) => <article key={creator.creatorId}><button type="button" className="creator-card-open" onClick={() => openCreator(creator.creatorId)}><Avatar index={index} size="xl" /><h3>{creator.displayName} <Check /></h3><p>{creator.bio}</p></button><button type="button" className={followed.has(creator.creatorId) ? "following" : "gradient-cta"} onClick={() => toggleFollow(creator.creatorId)}>{followed.has(creator.creatorId) ? "Following" : "Follow"}</button></article>)}</div> : <EmptyState icon={<Search />} title="No creators found" body="Try a different name or topic." />}</section>
      <section className="panel"><SectionTitle icon={<Radio />} title="Live worlds" action={<button type="button" onClick={() => navigate("home")}>Home</button>} />{liveSessions.length ? <div className="live-cards">{liveSessions.slice(0, 3).map((session, index) => <button key={session.id} type="button" onClick={() => window.location.assign(`/live/${session.id}`)}><Thumb index={index % 6}><span className="live-label">LIVE</span><div><Avatar index={index} size="sm" /><strong>{creatorDisplayName(session.creatorId, directory)}</strong></div></Thumb><h3>{session.title}</h3>{session.description && <small>{session.description}</small>}</button>)}</div> : <EmptyState icon={<Radio />} title="No live broadcasts" body="Active broadcasts will appear here." />}</section>
    </div>
  );
}

function ClipsView({ clips, playing, setPlaying, openEditor, openLightbox }: { clips: ClipResponse[]; playing: number | null; setPlaying: (v: number | null) => void; openEditor: () => void; openLightbox: (url: string, title?: string) => void }) {
  const featured = clips[0] ?? null;
  return (
    <div className="content-stack">
      {featured && <section className="featured-clip"><Thumb index={0} className="featured-visual">{featured.thumbnailUrl && <img src={featured.thumbnailUrl} alt="" loading="lazy" />}<button type="button" onClick={() => featured.videoUrl && openLightbox(featured.videoUrl, featured.title)} aria-label="Play featured clip"><Play /></button></Thumb><div><span className="eyebrow">Featured clip</span><h2>{featured.title}</h2><p>{featured.caption ?? "Published clip"}</p><div className="clip-actions"><button className="gradient-cta" type="button" onClick={() => featured.videoUrl && openLightbox(featured.videoUrl, featured.title)} disabled={!featured.videoUrl}><Play />Watch</button><button className="secondary-cta" type="button" onClick={openEditor}><Film /> Open clipper</button></div></div></section>}
      <section className="panel"><SectionTitle icon={<Clapperboard />} title="Fresh clips" action={<button type="button" onClick={openEditor}>Create a clip</button>} />{clips.length ? <div className="clip-grid">{clips.map((clip, index) => <article key={clip.id}><button type="button" className="clip-visual" onClick={() => { setPlaying(playing === index ? null : index); if (clip.videoUrl) openLightbox(clip.videoUrl, clip.title); }}><Thumb index={index % 6}>{clip.thumbnailUrl ? <img src={clip.thumbnailUrl} alt="" loading="lazy" /> : <span>{playing === index ? <Pause /> : <Play />}</span>}</Thumb></button><h3>{clip.title}</h3><div><span>{clip.caption ?? "Published clip"}</span></div></article>)}</div> : <EmptyState icon={<Clapperboard />} title="No published clips" body="Published clips will appear here." />}</section>
    </div>
  );
}

function InboxView({ tab, setTab, selectedReply, setSelectedReply, selectedMessageId, setSelectedMessageId, openAnswer, notify, replies, messages, setMessages, notifications, openNotification, creatorId }: { tab: InboxTab; setTab: (v: InboxTab) => void; selectedReply: number; setSelectedReply: (v: number) => void; selectedMessageId: string | null; setSelectedMessageId: (id: string | null) => void; openAnswer: () => void; notify: (t: string) => void; replies: ReplyResponse[]; messages: DirectMessageResponse[]; setMessages: (messages: DirectMessageResponse[] | ((current: DirectMessageResponse[]) => DirectMessageResponse[])) => void; notifications: NotificationResponse[]; openNotification: (item: NotificationResponse) => void; creatorId: string | null }) {
  const activeReply = replies[selectedReply] ?? null;
  const unreadMessages = messages.filter((message) => message.recipientCreatorId === creatorId && !message.read).length;
  const systemItems: { title: string; body: string }[] = [
    { title: "Two-factor authentication is available", body: "Protect your account with an extra security step." },
    { title: "Your weekly creator recap is ready", body: "See what resonated with your audience." },
  ];
  return (
    <div className="inbox-shell panel">
      <div className="inbox-tabs" role="tablist"><button className={tab === "activity" ? "active" : ""} type="button" onClick={() => setTab("activity")}>Activity {notifications.some((item) => !item.read) && <i>{notifications.filter((item) => !item.read).length}</i>}</button><button className={tab === "messages" ? "active" : ""} type="button" onClick={() => setTab("messages")}>Messages {unreadMessages > 0 && <i>{unreadMessages}</i>}</button><button className={tab === "private" ? "active" : ""} type="button" onClick={() => setTab("private")}>Just for You {replies.length > 0 && <i>{replies.length}</i>}</button><button className={tab === "system" ? "active" : ""} type="button" onClick={() => setTab("system")}>System</button></div>
      {tab === "activity" && <div className="activity-list">{notifications.length ? notifications.map((item, index) => <button type="button" key={item.id} onClick={() => void openNotification(item)}><Avatar index={index} size="md" /><span><strong>{item.title}</strong><small>{item.body}</small></span><ChevronDown /></button>) : <EmptyState icon={<Bell />} title="No activity yet" body="New replies, follows, and live events will appear here." />}</div>}
      {tab === "messages" && <DirectMessagesView messages={messages} setMessages={setMessages} selectedMessageId={selectedMessageId} setSelectedMessageId={setSelectedMessageId} creatorId={creatorId} notify={notify} />}
      {tab === "system" && <div className="activity-list">{systemItems.map((item) => <button key={item.title} type="button" onClick={() => notify(item.body)}><span className="system-icon"><Shield /></span><span><strong>{item.title}</strong><small>{item.body}</small></span><ChevronDown /></button>)}</div>}
      {tab === "private" && (activeReply ? <div className="private-inbox"><div className="message-list">{replies.map((item, index) => <button type="button" key={item.id} className={selectedReply === index ? "active" : ""} onClick={() => setSelectedReply(index)}><Avatar index={index} size="md" /><span><strong>{item.anonymous ? "Anonymous" : item.sender?.displayName ?? "Reply"}</strong><small>{item.text}</small></span></button>)}</div><section className="message-detail"><div className="message-detail-head"><Avatar index={selectedReply} size="lg" /><div><span className="eyebrow">Just for You</span><h2>{activeReply.anonymous ? "Anonymous" : activeReply.sender?.displayName ?? "Reply"}</h2><small>Visible only to you and the sender</small></div><IconButton label="Message options"><Ellipsis /></IconButton></div><div className="message-bubble">{activeReply.text}</div>{activeReply.allowPublicAnswer && <div className="answer-note"><Sparkles /><span><strong>This sender allowed a Public Answer</strong><small>You can share selected text without revealing who sent it.</small></span><button type="button" onClick={openAnswer}>Create Public Answer</button></div>}</section></div> : <EmptyState icon={<Lock />} title="Nothing in Just for You" body="Creator-only replies will appear here." />)}
    </div>
  );
}

function DirectMessagesView({ messages, setMessages, selectedMessageId, setSelectedMessageId, creatorId, notify }: { messages: DirectMessageResponse[]; setMessages: (messages: DirectMessageResponse[] | ((current: DirectMessageResponse[]) => DirectMessageResponse[])) => void; selectedMessageId: string | null; setSelectedMessageId: (id: string | null) => void; creatorId: string | null; notify: (message: string) => void }) {
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const activeMessage = messages.find((message) => message.id === selectedMessageId) ?? messages[0] ?? null;
  const otherUserId = activeMessage ? (activeMessage.recipientCreatorId === creatorId ? activeMessage.senderId : activeMessage.recipientUserId) : null;
  const otherDisplayName = activeMessage ? (activeMessage.recipientCreatorId === creatorId ? activeMessage.senderDisplayName : activeMessage.recipientDisplayName) : null;
  const conversations = messages.reduce<Array<{ message: DirectMessageResponse; otherUserId: string | null; displayName: string; unread: boolean }>>((items, message) => {
    const incoming = message.recipientCreatorId === creatorId;
    const participantId = incoming ? message.senderId : message.recipientUserId;
    const existing = items.find((item) => item.otherUserId === participantId);
    if (existing) {
      existing.unread ||= incoming && !message.read;
      return items;
    }
    items.push({ message, otherUserId: participantId, displayName: incoming ? message.senderDisplayName ?? "Message" : message.recipientDisplayName ?? "Message", unread: incoming && !message.read });
    return items;
  }, []);
  const threadMessages = otherUserId ? messages
    .filter((message) => {
      const incoming = message.recipientCreatorId === creatorId;
      return (incoming ? message.senderId : message.recipientUserId) === otherUserId;
    })
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) : [];

  useEffect(() => {
    if (!activeMessage || activeMessage.read || activeMessage.recipientCreatorId !== creatorId) return;
    let cancelled = false;
    void apiClient.post<DirectMessageResponse>(`/api/messages/${activeMessage.id}/read`, {}).then((readMessage) => {
      if (cancelled) return;
      setMessages((current) => current.map((message) => message.id === readMessage.id ? readMessage : message));
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeMessage, creatorId, setMessages]);

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!reply.trim() || !otherUserId) return;
    setSending(true);
    try {
      const sent = await apiClient.post<DirectMessageResponse>("/api/messages/reply", { recipientUserId: otherUserId, message: reply.trim() });
      setMessages((current) => [sent, ...current.filter((message) => message.id !== sent.id)]);
      setSelectedMessageId(sent.id);
      setReply("");
      notify("Message sent");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Message could not be sent");
    } finally {
      setSending(false);
    }
  };

  if (!activeMessage) return <EmptyState icon={<Send />} title="No messages yet" body="Direct messages will appear here." />;

  return <div className="private-inbox"><div className="message-list">{conversations.map((conversation, index) => <button type="button" key={conversation.otherUserId ?? conversation.message.id} className={conversation.otherUserId === otherUserId ? "active" : ""} onClick={() => setSelectedMessageId(conversation.message.id)}><Avatar index={index} size="md" /><span><strong>{conversation.displayName}{conversation.unread && <i />}</strong><small>{conversation.message.message}</small></span></button>)}</div><section className="message-detail"><div className="message-detail-head"><Avatar index={Math.max(conversations.findIndex((conversation) => conversation.otherUserId === otherUserId), 0)} size="lg" /><div><span className="eyebrow">Messages</span><h2>{otherDisplayName ?? "Message"}</h2><small>Private conversation</small></div><IconButton label="Message options"><Ellipsis /></IconButton></div><div className="message-thread" aria-live="polite">{threadMessages.map((message) => { const incoming = message.recipientCreatorId === creatorId; return <div className={`message-bubble ${incoming ? "incoming" : "outgoing"}`} key={message.id}><span>{message.message}</span><time>{new Date(message.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</time></div>; })}</div><form className="message-reply" onSubmit={sendReply}><input value={reply} onChange={(event) => setReply(event.target.value)} placeholder={`Reply to ${otherDisplayName ?? "this person"}...`} /><button className="gradient-cta" type="submit" disabled={!reply.trim() || sending}><Send /></button></form></section></div>;
}

function ProfileView({ tab, setTab, openSettings, editProfile, newPost, goLive, profile, posts, clips, followingCreators, toggleFollow, openCreator, openLightbox }: { tab: "posts" | "media" | "clips"; setTab: (v: "posts" | "media" | "clips") => void; openSettings: () => void; editProfile: () => void; newPost: () => void; goLive: () => void; profile: CreatorProfileResponse | null; posts: PostResponse[]; clips: ClipResponse[]; followingCreators: CreatorSearchResponse[]; toggleFollow: (creatorId: string) => void; openCreator: (creatorId: string) => void; openLightbox: (url: string, title?: string) => void }) {
  const [showFollowing, setShowFollowing] = useState(false);
  const stats = [
    { label: "Posts", value: posts.length },
    { label: "Followers", value: profile?.followerCount ?? 0 },
    { label: "Following", value: followingCreators.length, onClick: () => setShowFollowing((visible) => !visible) },
  ];
  return (
    <div className="profile-shell">
      <section className="profile-card panel"><div className="profile-cover" style={profile?.coverImageUrl ? { backgroundImage: `url(${profile.coverImageUrl})` } : undefined} /><div className="profile-main"><span className="profile-avatar"><Avatar index={0} size="xl" /></span><div className="profile-actions"><button className="secondary-cta" type="button" onClick={editProfile}>Edit profile</button><IconButton label="Settings" onClick={openSettings}><Settings /></IconButton></div><h2>{profile?.displayName ?? "Your profile"} {profile?.verified && <Check />}</h2><p>{profile?.bio ?? "Add a bio to tell people about your work."}</p><div className="profile-stats">{stats.map((stat) => <button type="button" key={stat.label} onClick={stat.onClick} disabled={!stat.onClick} aria-expanded={stat.label === "Following" ? showFollowing : undefined}><strong>{formatCount(stat.value)}</strong><span>{stat.label}</span></button>)}</div>{showFollowing && <div className="following-panel"><div className="following-panel-head"><strong>Following</strong><button type="button" onClick={() => setShowFollowing(false)} aria-label="Close following list"><X /></button></div><div className="following-scroll">{followingCreators.length ? followingCreators.map((creator, index) => <div className="following-person" key={creator.creatorId}><button type="button" onClick={() => openCreator(creator.creatorId)}><Avatar index={index} size="md" /><span><strong>{creator.displayName}</strong><small>{creator.bio || creator.tagline || "View profile"}</small></span></button><button type="button" onClick={() => void toggleFollow(creator.creatorId)}>Following</button></div>) : <p>You are not following anyone yet.</p>}</div></div>}<div className="profile-ctas"><button className="gradient-cta" onClick={newPost} type="button"><Plus />New post</button><button className="secondary-cta" onClick={goLive} type="button"><Radio />Go Live</button></div></div></section>
      <div className="profile-tabs" role="tablist"><button className={tab === "posts" ? "active" : ""} onClick={() => setTab("posts")} type="button">Posts & Public Answers</button><button className={tab === "media" ? "active" : ""} onClick={() => setTab("media")} type="button">Media</button><button className={tab === "clips" ? "active" : ""} onClick={() => setTab("clips")} type="button">Clips</button></div>
      {tab === "posts" && <div className="profile-posts">{posts.length ? posts.map((post) => <article className="mini-post panel" key={post.id}><div><Avatar index={0} size="md" /><span><strong>{profile?.displayName ?? "Creator"}</strong><small>Public post · {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</small></span></div><p>{post.content}</p>{post.mediaUrl && (post.mediaUrl.match(/\.(mp4|webm|mov|ogg)(\?|$)/i) ? <video className="mini-video" src={post.mediaUrl} controls preload="metadata" /> : <button type="button" className="profile-image-button" onClick={() => openLightbox(post.mediaUrl!, post.title)} aria-label="Open media"><img src={post.mediaUrl} alt={post.title} /></button>)}</article>) : <EmptyState icon={<Plus />} title="No posts yet" body="Create your first post to share it here." action="Create post" onAction={newPost} />}</div>}
      {tab === "media" && (posts.some((post) => post.mediaUrl) ? <div className="media-grid">{posts.filter((post) => post.mediaUrl).map((post) => post.mediaUrl?.match(/\.(mp4|webm|mov|ogg)(\?|$)/i) ? <video key={post.id} className="media-video" src={post.mediaUrl} controls preload="metadata" /> : <button key={post.id} type="button" className="profile-media-button" onClick={() => openLightbox(post.mediaUrl!, post.title)} aria-label={`Open ${post.title}`}><img className="profile-media-image" src={post.mediaUrl!} alt={post.title} /></button>)}</div> : <EmptyState icon={<ImageIcon />} title="No media yet" body="Photos and videos from your published posts will appear here." />)}
      {tab === "clips" && (clips.length ? <div className="clip-grid profile-clips">{clips.map((clip, index) => <button key={clip.id} type="button" onClick={() => clip.videoUrl && openLightbox(clip.videoUrl, clip.title)}><Thumb index={index % 6}>{clip.thumbnailUrl && <img src={clip.thumbnailUrl} alt="" loading="lazy" />}</Thumb><h3>{clip.title}</h3>{clip.caption && <small>{clip.caption}</small>}</button>)}</div> : <EmptyState icon={<Clapperboard />} title="No published clips" body="Published clips will appear here." />)}
    </div>
  );
}

function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

function creatorDisplayName(creatorId: string, directory: CreatorSearchResponse[]): string {
  return directory.find((creator) => creator.creatorId === creatorId)?.displayName ?? "Creator";
}

function ModalLayer({ modal, close, postDraft, setPostDraft, publishPost, notify, selectedReply, media, setMedia, busy, profile, setProfile, threadPost, lightbox, selectedNotification }: { modal: Exclude<Modal, null>; close: () => void; postDraft: string; setPostDraft: (v: string) => void; publishPost: () => void; notify: (v: string) => void; selectedReply: ReplyResponse | null; media: File | null; setMedia: (file: File | null) => void; busy: boolean; profile: CreatorProfileResponse | null; setProfile: (profile: CreatorProfileResponse) => void; threadPost: PostResponse | null; lightbox: { url: string; title?: string } | null; selectedNotification: { title: string; body: string; kind: "activity" | "system" } | null }) {
  const title = { create: "Create a post", "edit-profile": "Edit profile", "public-answer": "Create a Public Answer", thread: "Post & replies", lightbox: lightbox?.title ?? "Media", "inbox-item": selectedNotification?.title ?? "Notification" }[modal];
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section className={`modal modal-${modal}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head"><div><span className="eyebrow">Afterglow</span><h2 id="modal-title">{title}</h2></div><IconButton label="Close" onClick={close}><X /></IconButton></div>
        {modal === "create" && <CreateModal draft={postDraft} setDraft={setPostDraft} publish={publishPost} media={media} setMedia={setMedia} busy={busy} />}
        {modal === "edit-profile" && <EditProfileModal close={close} notify={notify} profile={profile} setProfile={setProfile} />}
        {modal === "public-answer" && selectedReply && <PublicAnswerModal reply={selectedReply} close={close} notify={notify} />}
        {modal === "thread" && threadPost && <ThreadModal post={threadPost} creatorName={profile?.displayName ?? "Creator"} />}
        {modal === "lightbox" && lightbox && <LightboxModal url={lightbox.url} title={lightbox.title} />}
        {modal === "inbox-item" && selectedNotification && <NotificationDetailModal item={selectedNotification} />}
      </section>
    </div>
  );
}

function LightboxModal({ url, title }: { url: string; title?: string }) {
  return (
    <div className="modal-body lightbox-body">
      {url ? <img src={url} alt={title ?? "Media"} className="lightbox-image" /> : <div className="lightbox-placeholder"><ImageIcon /><p>{title ?? "Preview unavailable in this environment."}</p></div>}
    </div>
  );
}

function NotificationDetailModal({ item }: { item: { title: string; body: string; kind: "activity" | "system" } }) {
  return (
    <div className="modal-body notification-detail-body">
      <span className="eyebrow">{item.kind === "system" ? "System" : "Activity"}</span>
      <h3>{item.title}</h3>
      <p>{item.body}</p>
    </div>
  );
}

function CreateModal({ draft, setDraft, publish, media, setMedia, busy }: { draft: string; setDraft: (v: string) => void; publish: () => void; media: File | null; setMedia: (file: File | null) => void; busy: boolean }) {
  const [mediaError, setMediaError] = useState("");
  const [previewUrl, setPreviewUrl] = useState(() => media ? URL.createObjectURL(media) : "");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectMedia = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setMediaError("Choose an image or video file.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setMediaError("The file must be smaller than 50 MB.");
      return;
    }
    setMediaError("");
    setMedia(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const removeMedia = () => {
    setMedia(null);
    setPreviewUrl("");
    setMediaError("");
  };

  return <div className="modal-body create-modal-body"><div className="modal-author"><Avatar index={0} size="md" /><span><strong>Creator</strong><span><Globe2 />Everyone</span></span></div><textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What’s happening in your world?" rows={6} />{previewUrl && <div className="upload-preview">{media?.type.startsWith("video/") ? <video src={previewUrl} controls /> : <img src={previewUrl} alt="Selected upload preview" />}</div>}<label className="upload-zone"><Upload /><span><strong>{media ? media.name : "Add a photo or video"}</strong><small>Images up to 10 MB or video up to 50 MB</small></span><input className="sr-only" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" onChange={(event) => selectMedia(event.target.files?.[0] ?? null)} /></label>{mediaError && <div className="upload-error" role="alert">{mediaError}</div>}<div className="modal-footer"><div>{media && <button type="button" className="secondary-cta" onClick={removeMedia}>Remove media</button>}</div><button className="gradient-cta" disabled={!draft.trim() || busy} onClick={publish} type="button">{busy ? "Publishing…" : media ? "Upload & publish" : "Publish"}</button></div></div>;
}

function EditProfileModal({ close, notify, profile, setProfile }: { close: () => void; notify: (v: string) => void; profile: CreatorProfileResponse | null; setProfile: (profile: CreatorProfileResponse) => void }) {
  const [name, setName] = useState(profile?.displayName ?? ""); const [bio, setBio] = useState(profile?.bio ?? ""); const [saving, setSaving] = useState(false);
  const save = async () => { setSaving(true); try { const updated = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", { displayName: name, bio, tagline: profile?.tagline ?? null, avatarUrl: profile?.avatarUrl ?? null, coverImageUrl: profile?.coverImageUrl ?? null, topics: profile?.topics ?? null, whispersEnabled: profile?.whispersEnabled ?? true }); setProfile(updated); notify("Profile updated"); close(); } catch (error) { notify(error instanceof ApiError ? error.message : "Profile update failed"); } finally { setSaving(false); } };
  return <div className="modal-body form-body"><div className="edit-avatar"><Avatar index={0} size="xl" /></div><label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label><label>Bio<textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} /><small>{bio.length}/500</small></label><div className="modal-footer"><button className="secondary-cta" type="button" onClick={close}>Cancel</button><button className="gradient-cta" type="button" disabled={!name.trim() || saving} onClick={() => void save()}>{saving ? "Saving…" : "Save changes"}</button></div></div>;
}


function PublicAnswerModal({ reply, close, notify }: { reply: ReplyResponse; close: () => void; notify: (v: string) => void }) {
  const [answer, setAnswer] = useState(""); const [quotedText, setQuotedText] = useState(reply.text); const [publishing, setPublishing] = useState(false);
  const publish = async () => { setPublishing(true); try { await apiClient.post(`/api/v1/inbox/just-for-you/${reply.id}/public-answers`, { quotedText, response: answer.trim() }); notify("Public Answer published without sender identity"); close(); } catch (error) { notify(error instanceof ApiError ? error.message : "Public Answer could not be published"); } finally { setPublishing(false); } };
  return <div className="modal-body answer-modal"><div className="quoted-message"><Lock /><span><small>Public-safe selected text</small><textarea value={quotedText} onChange={(event) => setQuotedText(event.target.value)} rows={3} /></span></div><div className="identity-shield"><Shield /><p>The server response never contains the private sender’s identity.</p></div><label>Your public response<textarea autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Share your answer..." rows={5} /></label><div className="modal-footer"><button className="secondary-cta" type="button" onClick={close}>Cancel</button><button className="gradient-cta" type="button" disabled={!answer.trim() || !quotedText.trim() || publishing} onClick={() => void publish()}>{publishing ? "Publishing…" : "Publish Public Answer"}</button></div></div>;
}

function ThreadModal({ post, creatorName }: { post: PostResponse; creatorName: string }) {
  const [replies, setReplies] = useState<ReplyResponse[]>([]);
  const isVideo = Boolean(post.mediaUrl?.match(/\.(mp4|webm|mov|ogg)(\?|$)/i));

  useEffect(() => {
    let active = true;
    apiClient.get<ReplyResponse[]>(`/api/v1/posts/${post.id}/replies`).then((items) => {
      if (active) setReplies(items);
    }).catch(() => {});
    return () => { active = false; };
  }, [post.id]);

  return <div className="modal-body thread-modal"><div className="thread-origin"><div><Avatar index={0} size="md" /><span><strong>{creatorName} <Check /></strong><small>{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()} · Public</small></span></div><p>{post.content}</p>{post.mediaUrl && (isVideo ? <video className="thread-media" src={post.mediaUrl} controls preload="metadata" /> : <img className="thread-media" src={post.mediaUrl} alt={post.title} />)}</div><h3>{replies.length} {replies.length === 1 ? "reply" : "replies"}</h3>{replies.map((reply, index) => <div className="thread-reply" key={reply.id}><Avatar index={index + 1} size="md" /><span><strong>{reply.anonymous ? "Anonymous" : reply.sender?.displayName ?? "Reply"}</strong><p>{reply.text}</p><small>{new Date(reply.createdAt).toLocaleDateString()}</small></span></div>)}</div>;
}

function EmptyState({ icon, title, body, action, onAction }: { icon: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span>{icon}</span><h2>{title}</h2><p>{body}</p>{action && <button className="gradient-cta" type="button" onClick={onAction}>{action}</button>}</div>;
}
