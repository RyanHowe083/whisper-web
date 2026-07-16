"use client";

import {
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Clapperboard,
  Compass,
  Ellipsis,
  Globe2,
  Heart,
  Home,
  Image as ImageIcon,
  Inbox,
  Lock,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Radio,
  Repeat2,
  Search,
  Send,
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
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ClipResponse, CreatorProfileResponse, CreatorSearchResponse, DirectMessageResponse, FeedItemResponse, FeedPageResponse, FeedScope, GifSearchItemResponse, InboxUnreadCountsResponse, LiveSessionResponse, MyReplyResponse, NotificationResponse, PostResponse, ReplyMediaUploadResponse, ReplyResponse, RepostResponse } from "@/lib/types/api";
import type { Audience, InboxTab, Modal, View } from "@/lib/ui-types";
import WhisperProfileView from "@/components/profile/WhisperProfileView";
import RepostAttribution from "@/components/reposts/RepostAttribution";
import { getAuthState, logout } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import FeedControls from "@/components/feed/FeedControls";
import FeedReasonMenu from "@/components/feed/FeedReasonMenu";
import { feedLabel, mergeFeedPages } from "@/lib/feed";
import { conversationDisclosure, requiredReplyVisibility } from "@/lib/conversation";
import AvatarDisplay from "@/components/AvatarDisplay";
import MediaRenderer, { ClipPreview, ImageMedia } from "@/components/media/MediaRenderer";
import { getMediaType } from "@/lib/media";
import ReplyMediaAttachments from "@/components/media/ReplyMediaAttachments";
import PostActionButton from "@/components/PostActionButton";
import ReportDialog from "@/components/safety/ReportDialog";
import PostMediaCarousel from "@/components/media/PostMediaCarousel";
import SignInPrompt from "@/components/auth/SignInPrompt";
import GuestState from "@/components/auth/GuestState";
import ClipComposer from "@/components/clips/ClipComposer";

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
  if (!onClick) return null;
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
  const [feedTab, setFeedTab] = useState<FeedScope>("for-you");
  const [postDraft, setPostDraft] = useState("");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [playing, setPlaying] = useState<number | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [inboxTab, setInboxTab] = useState<InboxTab>("activity");
  const [selectedReplyIndex, setSelectedReplyIndex] = useState(0);
  const [selectedDirectMessageId, setSelectedDirectMessageId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<"posts" | "media" | "clips" | "saved">("posts");
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [reposts, setReposts] = useState<RepostResponse[]>([]);
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [creatorDirectory, setCreatorDirectory] = useState<CreatorSearchResponse[]>([]);
  const [postMedia, setPostMedia] = useState<File[]>([]);
  const [pendingPost, setPendingPost] = useState<PostResponse | null>(null);
  const [uploadedPostMediaCount, setUploadedPostMediaCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [privateReplies, setPrivateReplies] = useState<ReplyResponse[]>([]);
  const [myReplies, setMyReplies] = useState<MyReplyResponse[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessageResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSessionResponse[]>([]);
  const [publishedClips, setPublishedClips] = useState<ClipResponse[]>([]);
  const [profileClips, setProfileClips] = useState<ClipResponse[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; title?: string } | null>(null);
  const [selectedNotification, setSelectedNotification] = useState<{ title: string; body: string; kind: "activity" | "system" } | null>(null);
  const [feedPages, setFeedPages] = useState<Record<FeedScope, FeedPageResponse | null>>({ "for-you": null, following: null, topics: null });
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState("");
  const [feedReloadKey, setFeedReloadKey] = useState(0);
  const [feedLoadingMore, setFeedLoadingMore] = useState(false);
  const [feedControlsOpen, setFeedControlsOpen] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState<InboxUnreadCountsResponse>({ activity: 0, justForYou: 0, system: 0, total: 0 });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedView = params.get("view");
    if (requestedView === "home" || requestedView === "explore" || requestedView === "clips" || requestedView === "inbox" || requestedView === "profile") setView(requestedView);
    const requestedInboxTab = params.get("tab");
    if (requestedInboxTab === "activity" || requestedInboxTab === "responses" || requestedInboxTab === "messages" || requestedInboxTab === "private" || requestedInboxTab === "system") setInboxTab(requestedInboxTab);
    if (params.get("feed") === "following" || params.get("feed") === "topics") setFeedTab(params.get("feed") as FeedScope);
    const sessionAvailable = Boolean(getAuthState().userId || process.env.NODE_ENV === "development" && getDevIdentity().userId);
    setSignedIn(sessionAvailable);
    if (params.get("compose") === "1") setModal(sessionAvailable ? "create-menu" : "sign-in");
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const sessionAvailable = Boolean(getAuthState().userId || process.env.NODE_ENV === "development" && getDevIdentity().userId);
        setSignedIn(sessionAvailable);
        const [directory, activeLive, publicClips] = await Promise.all([
          apiClient.get<CreatorSearchResponse[]>("/api/creators/search"),
          apiClient.get<LiveSessionResponse[]>("/api/live/active"),
          apiClient.get<ClipResponse[]>("/api/clips"),
        ]);
        setCreatorDirectory(directory);
        setLiveSessions(activeLive);
        setPublishedClips(publicClips);
        setFollowed(new Set(directory.filter((creator) => creator.followedByCurrentUser).map((creator) => creator.creatorId)));
        if (!sessionAvailable) {
          setProfile(null);
          setPosts([]);
          setReposts([]);
          setProfileClips([]);
          setPrivateReplies([]);
          setMyReplies([]);
          setDirectMessages([]);
          setNotifications([]);
          setUnreadCounts({ activity: 0, justForYou: 0, system: 0, total: 0 });
          return;
        }
        const [activity, messages, counts, sentReplies] = await Promise.all([
          apiClient.get<NotificationResponse[]>("/api/fan/notifications"),
          apiClient.get<DirectMessageResponse[]>("/api/messages/all"),
          apiClient.get<InboxUnreadCountsResponse>("/api/v1/inbox/unread-counts"),
          apiClient.get<MyReplyResponse[]>("/api/fan/inbox"),
        ]);
        setNotifications(activity);
        setDirectMessages(messages);
        setUnreadCounts(counts);
        setMyReplies(sentReplies);
        setSelectedDirectMessageId((current) => current ?? messages[0]?.id ?? null);
        try {
          const ownProfile = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
          const [ownPosts, ownReposts, ownClips] = await Promise.all([
            apiClient.get<PostResponse[]>("/api/creator/posts"),
            apiClient.get<RepostResponse[]>(`/api/creators/${encodeURIComponent(ownProfile.id)}/reposts`),
            apiClient.get<ClipResponse[]>(`/api/creators/${encodeURIComponent(ownProfile.id)}/clips`),
          ]);
          const justForYou = ownProfile.creatorToolsEnabled ? await apiClient.get<ReplyResponse[]>("/api/v1/inbox/just-for-you") : [];
          setProfile(ownProfile);
          setPosts(ownPosts
            .filter((post) => post.published)
            .sort((a, b) => new Date(b.publishedAt ?? b.createdAt).getTime() - new Date(a.publishedAt ?? a.createdAt).getTime()));
          setReposts(ownReposts);
          setCreatorDirectory(directory.filter((creator) => creator.creatorId !== ownProfile.id));
          setProfileClips(ownClips);
          setPrivateReplies(justForYou);
        } catch (error) {
          if (!(error instanceof ApiError && (error.status === 403 || error.status === 404))) throw error;
          setProfile(null);
          setPosts([]);
          setReposts([]);
          setProfileClips([]);
          setPrivateReplies([]);
        }
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) setToast(errorMessage(error));
      }
    };
    void load();
    window.addEventListener("storage", load);
    window.addEventListener("whisper:reposts-changed", load);
    return () => {
      window.removeEventListener("storage", load);
      window.removeEventListener("whisper:reposts-changed", load);
    };
  }, []);

  useEffect(() => {
    if (!signedIn) {
      setFeedLoading(false);
      setFeedError("");
      return;
    }
    const controller = new AbortController();
    setFeedLoading(true);
    setFeedError("");
    const loadFeed = async () => {
      const page = await apiClient.get<FeedPageResponse>(`/api/v1/feed?scope=${feedTab}&limit=20`, { signal: controller.signal });
      if (feedTab === "following" && followed.size > 0 && page.items.length === 0) {
        return apiClient.get<FeedPageResponse>("/api/fan/feed?scope=following&limit=20", { signal: controller.signal });
      }
      return page;
    };
    void loadFeed()
      .then((page) => setFeedPages((current) => ({ ...current, [feedTab]: page })))
      .catch((error) => {
        if (!controller.signal.aborted) setFeedError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setFeedLoading(false);
      });
    return () => controller.abort();
  }, [feedTab, followed, feedReloadKey, signedIn]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentTitle = useMemo(() => ({ home: "Home", explore: "Explore", clips: "Clips", inbox: "Replies", profile: "Profile" })[view], [view]);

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

  async function openNotification(item: NotificationResponse, section: "activity" | "system" = "activity") {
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
    } else if (item.relatedEntityType === "WHISPER") {
      setInboxTab("responses");
      navigate("inbox");
    } else {
      setSelectedNotification({ title: item.title, body: item.body ?? "", kind: section });
      setModal("inbox-item");
    }
    if (!item.read) {
      void apiClient.post<InboxUnreadCountsResponse>(`/api/v1/inbox/${section}/${item.id}/read`).then((counts) => {
        setNotifications((current) => current.map((notification) => notification.id === item.id ? { ...notification, read: true } : notification));
        setUnreadCounts(counts);
      }).catch(() => {});
    }
  }

  function openLiveStudio() {
    if (!signedIn) return setModal("sign-in");
    if (!profile?.creatorToolsEnabled) return window.location.assign("/onboarding/creator");
    window.location.assign("/creator/live");
  }

  function openCreate() {
    setModal(signedIn ? "create-menu" : "sign-in");
  }

  async function signOut() {
    if (!window.confirm("Sign out of Whisper?")) return;
    await logout();
    setPosts([]);
    setPrivateReplies([]);
    setMyReplies([]);
    setDirectMessages([]);
    setNotifications([]);
    setFeedPages({ "for-you": null, following: null, topics: null });
    window.location.replace("/login");
  }

  async function publishPost() {
    if (!postDraft.trim() && postMedia.length === 0) return setToast("Add text or at least one image first");
    setBusy(true);
    let post = pendingPost;
    try {
      if (!post) {
        post = await apiClient.post<PostResponse>("/api/creator/posts", {
          title: postDraft.trim().slice(0, 80) || `${postMedia.length > 1 ? "Photo carousel" : "Photo"}`,
          content: postDraft.trim(),
        });
        setPendingPost(post);
      }
      for (let index = uploadedPostMediaCount; index < postMedia.length; index += 1) {
        await apiClient.upload<{ publicUrl: string }>(`/api/creator/posts/${post.id}/media`, postMedia[index]);
        setUploadedPostMediaCount(index + 1);
      }
      const published = await apiClient.patch<PostResponse>(`/api/creator/posts/${post.id}/publish`);
      setPosts((current) => [published, ...current.filter((item) => item.id !== published.id)]);
      setPostDraft("");
      setPostMedia([]);
      setPendingPost(null);
      setUploadedPostMediaCount(0);
      setModal(null);
      setToast("Post published");
      navigate("home");
    } catch (error) {
      setToast(post ? `Your draft is safe. ${errorMessage(error)}` : errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggleFollow(creatorId: string) {
    if (!signedIn) {
      setModal("sign-in");
      return false;
    }
    try {
      if (followed.has(creatorId)) await apiClient.delete<void>(`/api/fan/creators/${creatorId}/follow`);
      else await apiClient.post(`/api/fan/creators/${creatorId}/follow`);
      setFollowed((current) => {
        const next = new Set(current);
        if (next.has(creatorId)) next.delete(creatorId); else next.add(creatorId);
        return next;
      });
      setFeedPages({ "for-you": null, following: null, topics: null });
      void apiClient.get<CreatorProfileResponse>("/api/creator/profile").then(setProfile).catch(() => undefined);
      return true;
    } catch (error) {
      setToast(errorMessage(error));
      return false;
    }
  }

  function refreshFeed() {
    setFeedPages({ "for-you": null, following: null, topics: null });
    setFeedReloadKey((value) => value + 1);
  }

  async function loadMoreFeed() {
    const current = feedPages[feedTab];
    if (!current?.nextCursor || feedLoadingMore) return;
    setFeedLoadingMore(true);
    setFeedError("");
    try {
      const next = await apiClient.get<FeedPageResponse>(`/api/v1/feed?scope=${feedTab}&limit=20&cursor=${encodeURIComponent(current.nextCursor)}`);
      setFeedPages((pages) => {
        const currentPage = pages[feedTab];
        return { ...pages, [feedTab]: currentPage ? mergeFeedPages(currentPage, next) : next };
      });
    } catch (error) {
      setFeedError(errorMessage(error));
    } finally {
      setFeedLoadingMore(false);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("home")} aria-label="Whisper home" type="button">Whisper<span>✦</span></button>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <NavButton view="home" active={view === "home"} icon={<Home />} label="Home" onClick={navigate} />
          <NavButton view="explore" active={view === "explore"} icon={<Compass />} label="Explore" onClick={navigate} />
          <NavButton view="clips" active={view === "clips"} icon={<Clapperboard />} label="Clips" onClick={navigate} />
          <NavButton view="inbox" active={view === "inbox"} icon={<Inbox />} label="Replies" onClick={navigate} badge={unreadCounts.total > 0} />
          <NavButton view="profile" active={view === "profile"} icon={<CircleUserRound />} label="Profile" onClick={navigate} />
        </nav>
        <div className="top-actions">
          <label className="search-shell">
            <Search aria-hidden="true" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") navigate("explore"); }} placeholder="Search" aria-label="Search Whisper" />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X /></button>}
          </label>
          <button className="gradient-cta desktop-create" type="button" onClick={openCreate}><Plus />Create</button>
          {signedIn ? <><IconButton label="Notifications" className="notification-button" onClick={() => { navigate("inbox"); setInboxTab("activity"); }}><Bell /><i /></IconButton><button className="top-avatar" onClick={() => navigate("profile")} aria-label="Open profile" type="button"><Avatar index={0} size="md" /></button><IconButton label="Sign out" onClick={() => void signOut()}><LogOut /></IconButton></> : <Link className="secondary-cta guest-sign-in" href="/login">Sign in</Link>}
        </div>
      </header>

      <header className="mobile-topbar">
        <button className="brand" onClick={() => navigate("home")} type="button">Whisper<span>✦</span></button>
        <div>
          {signedIn && <><IconButton label="Notifications" className="notification-button" onClick={() => navigate("inbox")}><Bell /><i /></IconButton><IconButton label="Sign out" onClick={() => void signOut()}><LogOut /></IconButton></>}
        </div>
      </header>

      {view === "home" ? signedIn ? (
        <div className="home-grid">
          <aside className="left-rail"><LiveRail sessions={liveSessions} directory={creatorDirectory} onGoLive={openLiveStudio} /></aside>
          <main className="main-feed" id="main-content">
            <MobileLive sessions={liveSessions} directory={creatorDirectory} onGoLive={openLiveStudio} />
            <div className="feed-heading">
              <div className="tabs" role="tablist" aria-label="Home feed">
                <button className={feedTab === "for-you" ? "active" : ""} role="tab" aria-selected={feedTab === "for-you"} onClick={() => setFeedTab("for-you")} type="button">For You</button>
                <button className={feedTab === "following" ? "active" : ""} role="tab" aria-selected={feedTab === "following"} onClick={() => setFeedTab("following")} type="button">Following</button>
                <button className={feedTab === "topics" ? "active" : ""} role="tab" aria-selected={feedTab === "topics"} onClick={() => setFeedTab("topics")} type="button">Topics</button>
              </div>
              <IconButton label="Feed controls" onClick={() => setFeedControlsOpen(true)}><SlidersHorizontal /></IconButton>
            </div>
            <button className="quick-composer" onClick={openCreate} type="button">
              <Avatar index={0} size="md" />
              <span>Share a moment...</span>
              <ImageIcon />
            </button>
            {feedLoading && !feedPages[feedTab] ? <FeedSkeleton label={`Loading ${feedLabel(feedTab)}`} /> : feedError && !feedPages[feedTab] ? (
              <EmptyState icon={<Shield />} title="Feed unavailable" body={feedError} action="Retry" onAction={() => { setFeedPages((current) => ({ ...current, [feedTab]: null })); setFeedReloadKey((current) => current + 1); }} />
            ) : feedTab === "following" && (feedPages.following?.items.length ?? 0) === 0 ? (
              <EmptyState icon={<UserPlus />} title="Your following feed is quiet" body="Follow a few people to make this space yours." action="Explore people" onAction={() => navigate("explore")} />
            ) : feedTab === "topics" && (feedPages.topics?.items.length ?? 0) === 0 ? (
              <EmptyState icon={<SlidersHorizontal />} title="Choose topics for this feed" body="Follow topics to build a chronological topic feed." action="Tune topics" onAction={() => setFeedControlsOpen(true)} />
            ) : (feedPages[feedTab]?.items.length ?? 0) === 0 ? (
              <EmptyState icon={<Plus />} title="Nothing to show yet" body="Published posts and Public Answers will appear here." />
            ) : (
              <div className="feed-post-list">
                {feedPages[feedTab]?.items.map((item) => <FeedItemCard key={`${item.itemType}-${item.itemId}`} item={item} scope={feedTab} notify={setToast} openLightbox={openLightbox} removed={refreshFeed} />)}
                {feedError && <div className="feed-page-error" role="alert"><span>{feedError}</span><button type="button" onClick={() => void loadMoreFeed()}>Retry</button></div>}
                {feedPages[feedTab]?.nextCursor ? <button className="secondary-cta feed-load-more" type="button" disabled={feedLoadingMore} onClick={() => void loadMoreFeed()}>{feedLoadingMore ? "Loading…" : "Load more"}</button> : <p className="feed-caught-up">You’re caught up for now.</p>}
              </div>
            )}
          </main>
          <aside className="right-rail"><DiscoveryRail navigate={navigate} followed={followed} toggleFollow={toggleFollow} directory={creatorDirectory} openCreator={openCreatorProfile} clips={publishedClips} /></aside>
        </div>
      ) : (
        <main className="page-shell" id="main-content"><GuestState title="Your feed starts when you sign in" body="Explore public posts and Clips now, or sign in to follow people and shape a Home feed that feels like yours." /></main>
      ) : (
        <main className="page-shell" id="main-content">
          <PageHeader title={currentTitle} subtitle={{ explore: "Find people, Clips, and live moments worth following.", clips: "Short videos from across Whisper.", inbox: "Replies, messages, and creator responses in one place.", profile: "Your corner of Whisper.", home: "" }[view]} onCreate={openCreate} />
          {view === "explore" && <ExploreView query={search} setQuery={setSearch} followed={followed} toggleFollow={toggleFollow} navigate={navigate} directory={creatorDirectory} openCreator={openCreatorProfile} liveSessions={liveSessions} />}
          {view === "clips" && <ClipsView clips={publishedClips} playing={playing} setPlaying={setPlaying} openEditor={() => setModal(signedIn ? "create-clip" : "sign-in")} openLightbox={openLightbox} />}
          {view === "inbox" && (signedIn ? <InboxView tab={inboxTab} setTab={setInboxTab} selectedReply={selectedReplyIndex} setSelectedReply={setSelectedReplyIndex} selectedMessageId={selectedDirectMessageId} setSelectedMessageId={setSelectedDirectMessageId} openAnswer={() => setModal("public-answer")} notify={setToast} replies={privateReplies} setReplies={setPrivateReplies} myReplies={myReplies} messages={directMessages} setMessages={setDirectMessages} notifications={notifications} openNotification={openNotification} creatorId={profile?.creatorToolsEnabled ? profile.id : null} counts={unreadCounts} setCounts={setUnreadCounts} /> : <GuestState title="Sign in to see your Replies" body="Your replies, messages, and system updates stay private to your account." />)}
          {view === "profile" && (signedIn ? <WhisperProfileView tab={profileTab} setTab={setProfileTab} openSettings={() => window.location.assign("/creator/profile")} editProfile={() => setModal("edit-profile")} newPost={() => setModal("create-post")} goLive={openLiveStudio} profile={profile} posts={posts} reposts={reposts} clips={profileClips} toggleFollow={toggleFollow} openCreator={openCreatorProfile} openLightbox={openLightbox} notify={setToast} /> : <GuestState title="Make Whisper yours" body="Sign in to see your profile, saved posts, likes, and the things you share." />)}
        </main>
      )}

      <button className="floating-create" onClick={openCreate} aria-label="Create" type="button"><Plus /></button>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavButton view="home" active={view === "home"} icon={<Home />} label="Home" onClick={navigate} />
        <NavButton view="explore" active={view === "explore"} icon={<Compass />} label="Explore" onClick={navigate} />
        <NavButton view="clips" active={view === "clips"} icon={<Clapperboard />} label="Clips" onClick={navigate} />
        <NavButton view="inbox" active={view === "inbox"} icon={<Inbox />} label="Replies" onClick={navigate} badge={unreadCounts.total > 0} />
        <NavButton view="profile" active={view === "profile"} icon={<CircleUserRound />} label="Profile" onClick={navigate} />
      </nav>

      {modal === "sign-in" ? <SignInPrompt action="join the conversation" close={() => setModal(null)} /> : modal && <ModalLayer modal={modal} close={() => setModal(null)} setModal={setModal} postDraft={postDraft} setPostDraft={setPostDraft} publishPost={() => void publishPost()} notify={setToast} selectedReply={privateReplies[selectedReplyIndex] ?? null} media={postMedia} setMedia={setPostMedia} busy={busy} profile={profile} setProfile={setProfile} lightbox={lightbox} selectedNotification={selectedNotification} clipCreated={(clip) => { setPublishedClips((items) => [clip, ...items]); setProfileClips((items) => [clip, ...items]); setModal(null); setToast("Clip published"); navigate("clips"); }} />}
      {feedControlsOpen && signedIn && <FeedControls close={() => setFeedControlsOpen(false)} changed={refreshFeed} notify={setToast} />}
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
            <Thumb index={index % 6}><ClipPreview videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /></Thumb>
            <span><strong>{clip.title}</strong><small>{clip.caption ?? "Published clip"}</small></span>
          </button>
        ))}
      </div>
      <div className="rail-divider" />
      <SectionTitle icon={<Users />} title="Discover people" action={<button type="button" onClick={() => navigate("explore")}>View all</button>} />
      <div className="creator-list">
        {directory.length === 0 && <p className="quiet-copy">No profiles are available yet.</p>}
        {directory.map((creator, index) => <div className="creator-row" key={creator.creatorId}><button type="button" className="creator-row-open" onClick={() => openCreator(creator.creatorId)}><Avatar index={index} size="md" /><span><strong>{creator.displayName} <Check /></strong><small>{creator.bio}</small></span></button><button className={followed.has(creator.creatorId) ? "following" : ""} onClick={() => toggleFollow(creator.creatorId)} type="button">{followed.has(creator.creatorId) ? "Following" : "Follow"}</button></div>)}
      </div>
      <button className="muted-cta" onClick={() => navigate("explore")} type="button">Find more people</button>
    </div>
  );
}

function FeedItemCard({ item, scope, notify, openLightbox, removed }: { item: FeedItemResponse; scope: FeedScope; notify: (text: string) => void; openLightbox: (url: string, title?: string) => void; removed: () => void }) {
  if (item.itemType === "CREATOR_POST" || item.itemType === "PROMOTED_POST" || item.itemType === "REPOST") {
    if (!item.conversationMode || !item.audience) return <div className="feed-item-shell"><FeedReasonMenu item={item} scope={scope} removed={removed} notify={notify} /><div className="feed-page-error" role="alert"><span>This post’s privacy settings could not be loaded safely.</span><button type="button" onClick={removed}>Retry</button></div></div>;
    if (item.itemType === "REPOST" && (!item.originalPostId || !item.reposterCreatorId || !item.reposterDisplayName)) return <div className="feed-item-shell"><div className="feed-page-error" role="alert"><span>This repost could not be attributed safely.</span><button type="button" onClick={removed}>Retry</button></div></div>;
    const post: PostResponse = {
      id: item.itemType === "REPOST" ? item.originalPostId! : item.itemId,
      creatorId: item.creatorId,
      title: item.title ?? "Post",
      content: item.previewText ?? "",
      mediaUrl: item.mediaPreviewUrl,
      mediaUrls: item.mediaUrls,
      published: true,
      createdAt: item.createdAt,
      publishedAt: item.createdAt,
      conversationMode: item.conversationMode,
      audience: item.audience,
      scheduledAt: null,
    };
    return <div className={`feed-item-shell ${item.itemType === "REPOST" ? "feed-repost-shell" : ""}`}><FeedReasonMenu item={item} scope={scope} removed={removed} notify={notify} />{item.itemType === "REPOST" && <RepostAttribution creatorId={item.reposterCreatorId!} displayName={item.reposterDisplayName!} avatarUrl={item.reposterAvatarUrl} repostedAt={item.createdAt} />}<PostCard post={post} creatorName={item.creatorDisplayName ?? "Creator"} creatorAvatarUrl={item.creatorAvatarUrl} onMedia={() => item.mediaPreviewUrl && openLightbox(item.mediaPreviewUrl, item.title ?? undefined)} onThread={() => item.destinationUrl && window.location.assign(item.destinationUrl)} notify={notify} /></div>;
  }
  return <div className="feed-item-shell"><FeedReasonMenu item={item} scope={scope} removed={removed} notify={notify} /><article className="post-card public-answer-card"><header className="post-author"><button type="button" className="author-button" onClick={() => window.location.assign(`/c/${item.creatorId}`)}><span className="avatar-ring"><AvatarDisplay name={item.creatorDisplayName ?? "Creator"} avatarUrl={item.creatorAvatarUrl} size={54} borderRadius="50%" /></span><span><strong>{item.creatorDisplayName ?? "Creator"}</strong><small>{new Date(item.createdAt).toLocaleDateString()} · {item.itemType === "LIVE_SESSION" ? "Live" : "Public Answer"}</small></span></button></header><span className="eyebrow">{item.itemType === "LIVE_SESSION" ? "Live now" : "Public Answer"}</span><h2>{item.title}</h2><p>{item.previewText}</p><div className="feed-card-footer"><button className="secondary-cta" type="button" onClick={() => item.destinationUrl && window.location.assign(item.destinationUrl)}>{item.actionLabel ?? "Open"}</button><ReportDialog targetType={item.itemType === "LIVE_SESSION" ? "LIVE_SESSION" : "PUBLIC_ANSWER"} targetId={item.itemId} targetLabel={item.itemType === "LIVE_SESSION" ? "live session" : "Public Answer"} triggerClassName="safety-report-inline" /></div></article></div>;
}

function PostCard({ post, creatorName, creatorAvatarUrl, onMedia, onThread, notify }: { post: PostResponse; creatorName: string; creatorAvatarUrl: string | null; onMedia: () => void; onThread: () => void; notify: (text: string) => void }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [repostCount, setRepostCount] = useState(0);
  const [replyCount, setReplyCount] = useState(0);
  const [reply, setReply] = useState("");
  const [audience, setAudience] = useState<Audience>(post.conversationMode === "JUST_CREATOR" ? "private" : "public");
  const [anonymous, setAnonymous] = useState(false);
  const [allowPublicAnswer, setAllowPublicAnswer] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [replying, setReplying] = useState(false);
  const [replyMedia, setReplyMedia] = useState<ReplyMediaUploadResponse[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [gif, setGif] = useState<GifSearchItemResponse | null>(null);
  const [gifOpen, setGifOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [interactionError, setInteractionError] = useState("");
  const [interactionReload, setInteractionReload] = useState(0);
  const [creatorRepliesEnabled, setCreatorRepliesEnabled] = useState<boolean | null>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const disclosure = conversationDisclosure(post.conversationMode, creatorName, post.audience);
  const configuredVisibility = requiredReplyVisibility(post.conversationMode);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<PostInteractionResponse>(`/api/v1/posts/${post.id}/interactions`),
      apiClient.get<ReplyResponse[]>(`/api/v1/posts/${post.id}/replies`),
      apiClient.get<CreatorProfileResponse>(`/api/creators/${post.creatorId}`),
    ]).then(([interaction, replies, creator]) => {
      if (!active) return;
      setInteractionError("");
      setLiked(interaction.liked);
      setSaved(interaction.bookmarked);
      setReposted(interaction.reposted);
      setLikeCount(interaction.likeCount);
      setRepostCount(interaction.repostCount);
      setReplyCount(replies.length);
      setCreatorRepliesEnabled(creator.whispersEnabled);
    }).catch((error) => {
      if (active) setInteractionError(error instanceof ApiError ? error.message : "Post activity could not be loaded");
    });
    return () => { active = false; };
  }, [post.creatorId, post.id, interactionReload]);

  const toggleInteraction = async (type: "likes" | "bookmarks" | "reposts", enabled: boolean) => {
    try {
      const path = `/api/v1/posts/${post.id}/${type}`;
      const interaction = enabled ? await apiClient.delete<PostInteractionResponse>(path) : await apiClient.post<PostInteractionResponse>(path);
      setLiked(interaction.liked);
      setSaved(interaction.bookmarked);
      setReposted(interaction.reposted);
      setLikeCount(interaction.likeCount);
      setRepostCount(interaction.repostCount);
      if (type === "reposts") {
        window.dispatchEvent(new Event("whisper:reposts-changed"));
        notify(enabled ? "Repost removed" : "Reposted to your profile");
      }
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "The interaction could not be saved");
    }
  };

  const submitReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!reply.trim()) return;
    setReplying(true);
    const publicImmediately = post.conversationMode !== "CREATOR_CURATED" && configuredVisibility === "PUBLIC" && !(post.conversationMode === "PUBLIC" && audience === "private");
    try {
      await apiClient.post<ReplyResponse>(`/api/v1/posts/${post.id}/replies`, {
        text: reply.trim(),
        visibility: post.conversationMode === "PUBLIC" ? (audience === "public" ? "PUBLIC" : "CREATOR_ONLY") : configuredVisibility,
        anonymousToCreator: audience === "private" && anonymous,
        allowPublicAnswer: audience === "private" && allowPublicAnswer,
        mediaIds: replyMedia.map((item) => item.mediaId),
        gifUrl: gif?.mediaUrl ?? null,
      });
      if (publicImmediately) setReplyCount((count) => count + 1);
      setReply("");
      setReplyMedia([]);
      setGif(null);
      notify(publicImmediately ? "Reply published" : post.conversationMode === "CREATOR_CURATED" ? "Reply sent for creator review" : `Sent privately to ${creatorName}`);
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "The reply could not be sent");
    } finally {
      setReplying(false);
    }
  };

  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return;
    if (replyMedia.length + files.length > 4) return notify("You can attach up to four images");
    setUploadingMedia(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("Choose images smaller than 10 MB");
        const uploaded = await apiClient.upload<ReplyMediaUploadResponse>("/api/v1/reply-media", file);
        setReplyMedia((items) => [...items, uploaded]);
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setUploadingMedia(false);
    }
  };

  const insertEmoji = (emoji: string) => {
    const input = replyRef.current;
    const start = input?.selectionStart ?? reply.length;
    const end = input?.selectionEnd ?? start;
    setReply(`${reply.slice(0, start)}${emoji}${reply.slice(end)}`);
    setEmojiOpen(false);
    window.requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(start + emoji.length, start + emoji.length); });
  };

  const share = async () => {
    const url = `${window.location.origin}/c/${post.creatorId}/p/${post.id}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: post.title, url });
        notify("Share sheet opened");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      notify("Post link copied");
    } catch {
      notify("The post link could not be shared");
    }
  };

  return (
    <article className="post-card" data-post-id={post.id}>
      <header className="post-author">
        <button type="button" className="author-button" onClick={() => window.location.assign(`/c/${post.creatorId}`)}><span className="avatar-ring"><AvatarDisplay name={creatorName} avatarUrl={creatorAvatarUrl} size={54} borderRadius="50%" /></span><span><strong>{creatorName} <Check /></strong><small>{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()} · <Globe2 /></small></span></button>
        <div className="post-menu-wrap">
          <IconButton label="More post options" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal /></IconButton>
          {menuOpen && <div className="post-menu"><button type="button" onClick={() => { setMenuOpen(false); void share(); }}><Share2 />Share post</button><button type="button" onClick={onThread}><MessageCircle />Open post</button><ReportDialog targetType="POST" targetId={post.id} targetLabel="post" triggerClassName="danger" /></div>}
        </div>
      </header>
      {interactionError && <div className="post-activity-error" role="alert"><span>{interactionError}</span><button type="button" onClick={() => setInteractionReload((value) => value + 1)}>Retry</button></div>}
      {post.content && <button className="post-copy" type="button" onClick={onThread}>{post.content}</button>}
      <PostMediaCarousel className="hero-photo" mediaUrl={post.mediaUrl} mediaUrls={post.mediaUrls} title={post.title} onOpen={onMedia} />
      <div className="post-actions">
        <PostActionButton label={liked ? "Unlike" : "Like"} className={liked ? "liked" : ""} onClick={() => void toggleInteraction("likes", liked)} aria-pressed={liked}><Heart /> <span>{formatCount(likeCount)}</span></PostActionButton>
        <PostActionButton label="View Replies" onClick={onThread}><MessageCircle /> <span>{formatCount(replyCount)}</span></PostActionButton>
        <PostActionButton label={reposted ? "Undo Repost" : "Repost"} className={reposted ? "reposted" : ""} onClick={() => void toggleInteraction("reposts", reposted)} aria-pressed={reposted}><Repeat2 /> <span>{formatCount(repostCount)}</span></PostActionButton>
        <PostActionButton label={saved ? "Remove Bookmark" : "Bookmark"} className={saved ? "saved" : ""} onClick={() => void toggleInteraction("bookmarks", saved)} aria-pressed={saved}><Bookmark /></PostActionButton>
        <PostActionButton label="Share" className="share-action" onClick={() => void share()}><Share2 /></PostActionButton>
      </div>
      {post.conversationMode === "DISABLED" || creatorRepliesEnabled === false ? <div className="reply-closed" role="status"><Lock /><span><strong>Replies are closed</strong><small>Existing replies keep their original visibility.</small></span></div> : <form className="reply-composer" onSubmit={submitReply}>
        <div className="reply-input-row"><Avatar index={0} size="md" /><label><span className="sr-only">Reply to {creatorName}</span><textarea ref={replyRef} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Reply to ${creatorName}...`} rows={2} /></label></div>
        {(replyMedia.length > 0 || gif) && <div className="reply-media-preview">{replyMedia.map((item) => <span key={item.mediaId}><ImageMedia src={item.url} alt="Reply attachment preview" /><button type="button" onClick={() => setReplyMedia((items) => items.filter((media) => media.mediaId !== item.mediaId))} aria-label="Remove image"><X /></button></span>)}{gif && <span><ImageMedia src={gif.previewUrl} alt={gif.title} /><button type="button" onClick={() => setGif(null)} aria-label="Remove GIF"><X /></button></span>}</div>}
        {post.conversationMode === "PUBLIC" && <fieldset className="audience-fieldset">
          <legend>Who can see this reply?</legend>
          <button type="button" className={audience === "public" ? "selected" : ""} onClick={() => setAudience("public")} role="radio" aria-checked={audience === "public"}><Globe2 /><span><strong>Public</strong><small>Everyone can see</small></span><i /></button>
          <button type="button" className={audience === "private" ? "selected" : ""} onClick={() => setAudience("private")} role="radio" aria-checked={audience === "private"}><Lock /><span><strong>Just {creatorName}</strong><small>Only the creator sees it</small></span><i /></button>
        </fieldset>}
        {(post.conversationMode === "JUST_CREATOR" || (post.conversationMode === "PUBLIC" && audience === "private")) && <div className="private-options"><label><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />Send anonymously</label><label><input type="checkbox" checked={allowPublicAnswer} onChange={(e) => setAllowPublicAnswer(e.target.checked)} />Allow {creatorName} to answer this publicly without showing my identity</label></div>}
        <dl className="reply-disclosure"><div><dt>Who can see this?</dt><dd>{post.conversationMode === "PUBLIC" && audience === "private" ? `Only you, ${creatorName}, and authorized moderators` : disclosure.whoCanSee}</dd></div><div><dt>Can the creator answer publicly?</dt><dd>{post.conversationMode === "PUBLIC" && audience === "private" ? (allowPublicAnswer ? "Yes, without showing your identity" : "No, unless you grant permission") : disclosure.publicAnswer}</dd></div><div><dt>Will my identity appear?</dt><dd>{post.conversationMode === "PUBLIC" && audience === "private" && anonymous ? "No" : disclosure.identityAppears}</dd></div><div><dt>Can the creator respond privately?</dt><dd>{disclosure.privateResponse}</dd></div></dl>
        <div className="composer-tools"><div><label className="icon-button" aria-label="Add photos"><ImageIcon /><input className="sr-only" type="file" accept="image/jpeg,image/png,image/gif,image/webp" multiple onChange={(event) => void uploadImages(event.target.files)} /></label><button type="button" className="gif-button" aria-label="Add GIF" onClick={() => setGifOpen((value) => !value)}>GIF</button><IconButton label="Add emoji" onClick={() => setEmojiOpen((value) => !value)}><Smile /></IconButton></div><button className="gradient-cta" type="submit" disabled={!reply.trim() || replying || uploadingMedia}>{replying ? "Sending…" : uploadingMedia ? "Uploading…" : "Reply"}</button></div>
        {emojiOpen && <div className="emoji-picker" role="dialog" aria-label="Choose emoji">{["❤️", "✨", "👏", "😂", "🔥", "🎉", "💜", "🙌", "😊", "🤯", "🌙", "🎨"].map((emoji) => <button type="button" key={emoji} onClick={() => insertEmoji(emoji)}>{emoji}</button>)}</div>}
        {gifOpen && <GifPicker select={(item) => { setGif(item); setGifOpen(false); }} />}
      </form>}
    </article>
  );
}

function GifPicker({ select }: { select: (item: GifSearchItemResponse) => void }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<GifSearchItemResponse[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void apiClient.get<GifSearchItemResponse[]>(`/api/v1/gifs?q=${encodeURIComponent(query)}`, { signal: controller.signal }).then(setItems).catch((reason) => {
        if (!controller.signal.aborted) setError(reason instanceof ApiError ? reason.message : "GIFs could not be loaded");
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    }, 250);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query]);
  return <div className="gif-picker" role="dialog" aria-label="Choose a GIF"><label><Search /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search GIFs" /></label>{loading ? <p role="status">Loading GIFs…</p> : error ? <p role="alert">{error}</p> : items.length ? <div>{items.map((item) => <button type="button" key={item.id} onClick={() => select(item)}><ImageMedia src={item.previewUrl} alt={item.title} /></button>)}</div> : <p>No GIFs found.</p>}</div>;
}

function PageHeader({ title, subtitle, onCreate }: { title: string; subtitle: string; onCreate: () => void }) {
  return <div className="page-header"><div><span className="eyebrow">Whisper</span><h1>{title}</h1><p>{subtitle}</p></div><button className="gradient-cta" type="button" onClick={onCreate}><Plus /> Create</button></div>;
}

function ExploreView({ query, setQuery, followed, toggleFollow, navigate, directory, openCreator, liveSessions }: { query: string; setQuery: (v: string) => void; followed: Set<string>; toggleFollow: (creatorId: string) => void; navigate: (v: View) => void; directory: CreatorSearchResponse[]; openCreator: (creatorId: string) => void; liveSessions: LiveSessionResponse[] }) {
  const filtered = directory.filter((creator) => `${creator.displayName} ${creator.bio ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="content-stack">
      <label className="explore-search"><Search /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people, moments, or topics" /></label>
      <section className="panel"><SectionTitle icon={<Sparkles />} title="Creators for you" />{filtered.length ? <div className="creator-cards">{filtered.map((creator, index) => <article key={creator.creatorId}><button type="button" className="creator-card-open" onClick={() => openCreator(creator.creatorId)}><Avatar index={index} size="xl" /><h3>{creator.displayName} <Check /></h3><p>{creator.bio}</p></button><button type="button" className={followed.has(creator.creatorId) ? "following" : "gradient-cta"} onClick={() => toggleFollow(creator.creatorId)}>{followed.has(creator.creatorId) ? "Following" : "Follow"}</button></article>)}</div> : <EmptyState icon={<Search />} title="No creators found" body="Try a different name or topic." />}</section>
      <section className="panel"><SectionTitle icon={<Radio />} title="Live worlds" action={<button type="button" onClick={() => navigate("home")}>Home</button>} />{liveSessions.length ? <div className="live-cards">{liveSessions.slice(0, 3).map((session, index) => <button key={session.id} type="button" onClick={() => window.location.assign(`/live/${session.id}`)}><Thumb index={index % 6}><span className="live-label">LIVE</span><div><Avatar index={index} size="sm" /><strong>{creatorDisplayName(session.creatorId, directory)}</strong></div></Thumb><h3>{session.title}</h3>{session.description && <small>{session.description}</small>}</button>)}</div> : <EmptyState icon={<Radio />} title="No live broadcasts" body="Active broadcasts will appear here." />}</section>
    </div>
  );
}

function ClipsView({ clips, playing, setPlaying, openEditor, openLightbox }: { clips: ClipResponse[]; playing: number | null; setPlaying: (v: number | null) => void; openEditor: () => void; openLightbox: (url: string, title?: string) => void }) {
  if (!clips.length) return <div className="content-stack"><EmptyState icon={<Clapperboard />} title="No Clips yet" body="Upload a short video or create one from a live replay." action="Create Clip" onAction={openEditor} /></div>;
  return <div className="short-video-feed whisper-clips-feed">{clips.map((clip, index) => <article className="short-video-card" key={clip.id}><button type="button" className="short-video-media" onClick={() => { setPlaying(playing === index ? null : index); if (clip.videoUrl) openLightbox(clip.videoUrl, clip.title); }} aria-label={`Play ${clip.title}`}><ClipPreview playable={playing === index} videoUrl={clip.videoUrl} thumbnailUrl={clip.thumbnailUrl} title={clip.title} durationSeconds={clip.durationSeconds} /></button><div className="short-video-copy"><div><span className="clip-origin">{clip.sourceType === "LIVE_REPLAY" ? <><Radio /> From live</> : <><Upload /> Uploaded Clip</>}</span><h2>{clip.title}</h2>{clip.caption && <p>{clip.caption}</p>}<small>{clip.creatorDisplayName ?? "Whisper member"}{typeof clip.viewCount === "number" ? ` · ${formatCount(clip.viewCount)} views` : ""}</small></div><ReportDialog targetType="CLIP" targetId={clip.id} targetLabel="Clip" triggerClassName="safety-report-inline" /></div></article>)}</div>;
}

function InboxView({ tab, setTab, selectedReply, setSelectedReply, selectedMessageId, setSelectedMessageId, openAnswer, notify, replies, setReplies, myReplies, messages, setMessages, notifications, openNotification, creatorId, counts, setCounts }: { tab: InboxTab; setTab: (v: InboxTab) => void; selectedReply: number; setSelectedReply: (v: number) => void; selectedMessageId: string | null; setSelectedMessageId: (id: string | null) => void; openAnswer: () => void; notify: (t: string) => void; replies: ReplyResponse[]; setReplies: (replies: ReplyResponse[] | ((current: ReplyResponse[]) => ReplyResponse[])) => void; myReplies: MyReplyResponse[]; messages: DirectMessageResponse[]; setMessages: (messages: DirectMessageResponse[] | ((current: DirectMessageResponse[]) => DirectMessageResponse[])) => void; notifications: NotificationResponse[]; openNotification: (item: NotificationResponse, section?: "activity" | "system") => void; creatorId: string | null; counts: InboxUnreadCountsResponse; setCounts: (counts: InboxUnreadCountsResponse) => void }) {
  const [moderatingReplyId, setModeratingReplyId] = useState<string | null>(null);
  const activeReply = replies[selectedReply] ?? null;
  const unreadMessages = messages.filter((message) => message.recipientCreatorId === creatorId && !message.read).length;
  const systemTypes = new Set(["ENTITLEMENT_GRANTED", "ENTITLEMENT_REVOKED", "MODERATION_ACTION", "CLIPPER_PERMISSION_GRANTED", "CLIPPER_PERMISSION_REVOKED"]);
  const activityItems = notifications.filter((item) => item.type !== "CREATOR_ONLY_REPLY" && !systemTypes.has(item.type));
  const systemItems = notifications.filter((item) => systemTypes.has(item.type));
  const selectReply = (index: number) => {
    setSelectedReply(index);
  };
  const moderateReply = async (reply: ReplyResponse, status: "APPROVED" | "REJECTED") => {
    setModeratingReplyId(reply.id);
    try {
      const updated = await apiClient.patch<ReplyResponse>(`/api/v1/creator/replies/${reply.id}/moderation`, { status });
      setReplies((current) => current.map((item) => item.id === updated.id ? updated : item));
      notify(status === "APPROVED" ? "Reply approved for the configured audience" : "Reply rejected and kept private");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "The moderation decision could not be saved");
    } finally {
      setModeratingReplyId(null);
    }
  };
  const controlReply = async (reply: ReplyResponse, action: "UNHIDE" | "REMOVE" | "BLOCK") => {
    setModeratingReplyId(reply.id);
    try {
      if (action === "BLOCK") await apiClient.post(`/api/creator/whispers/${reply.id}/block`, { reason: "Blocked from creator space" });
      else await apiClient.patch<ReplyResponse>(`/api/v1/creator/replies/${reply.id}/visibility`, { action });
      if (action === "UNHIDE") setReplies((current) => current.filter((item) => item.id !== reply.id));
      else if (action === "REMOVE") setReplies((current) => current.filter((item) => item.id !== reply.id));
      notify(action === "BLOCK" ? "Sender blocked from your space" : action === "REMOVE" ? "Reply removed" : "Reply restored publicly");
    } catch (caught) { notify(caught instanceof ApiError ? caught.message : "The creator action could not be saved"); }
    finally { setModeratingReplyId(null); }
  };
  useEffect(() => {
    if (tab !== "private" || !activeReply || activeReply.read) return;
    let cancelled = false;
    void apiClient.post<InboxUnreadCountsResponse>(`/api/v1/inbox/just-for-you/${activeReply.id}/read`).then((updated) => {
      if (cancelled) return;
      setReplies((current) => current.map((reply) => reply.id === activeReply.id ? { ...reply, read: true } : reply));
      setCounts(updated);
    }).catch((error) => {
      if (!cancelled) notify(error instanceof ApiError ? error.message : "Unread state could not be updated");
    });
    return () => { cancelled = true; };
  }, [activeReply, notify, setCounts, setReplies, tab]);
  return (
    <div className="inbox-shell panel">
      <div className="inbox-tabs" role="tablist"><button className={tab === "activity" ? "active" : ""} type="button" onClick={() => setTab("activity")}>Activity {counts.activity > 0 && <i>{counts.activity}</i>}</button><button className={tab === "responses" ? "active" : ""} type="button" onClick={() => setTab("responses")}>My Replies</button><button className={tab === "messages" ? "active" : ""} type="button" onClick={() => setTab("messages")}>Messages {unreadMessages > 0 && <i>{unreadMessages}</i>}</button>{creatorId && <button className={tab === "private" ? "active" : ""} type="button" onClick={() => setTab("private")}>For creators {counts.justForYou > 0 && <i>{counts.justForYou}</i>}</button>}<button className={tab === "system" ? "active" : ""} type="button" onClick={() => setTab("system")}>System {counts.system > 0 && <i>{counts.system}</i>}</button></div>
      {tab === "activity" && <div className="activity-list">{activityItems.length ? activityItems.map((item, index) => <button type="button" key={item.id} onClick={() => void openNotification(item)}><Avatar index={index} size="md" /><span><strong>{item.title}</strong><small>{item.body}</small></span><ChevronDown /></button>) : <EmptyState icon={<Bell />} title="No activity yet" body="New replies, follows, and live events will appear here." />}</div>}
      {tab === "messages" && <DirectMessagesView messages={messages} setMessages={setMessages} selectedMessageId={selectedMessageId} setSelectedMessageId={setSelectedMessageId} creatorId={creatorId} notify={notify} />}
      {tab === "responses" && <MyRepliesView replies={myReplies} />}
      {tab === "system" && <div className="activity-list">{systemItems.length ? systemItems.map((item) => <button key={item.id} type="button" onClick={() => void openNotification(item, "system")}><span className="system-icon"><Shield /></span><span><strong>{item.title}</strong><small>{item.body}</small></span><ChevronDown /></button>) : <EmptyState icon={<Shield />} title="No system messages" body="Account and moderation updates will appear here." />}</div>}
      {tab === "private" && (activeReply ? <div className="private-inbox"><div className="message-list">{replies.map((item, index) => <button type="button" key={item.id} className={selectedReply === index ? "active" : ""} onClick={() => selectReply(index)}><Avatar index={index} size="md" /><span><strong>{item.anonymous ? "Anonymous" : item.sender?.displayName ?? "Reply"}{item.moderationStatus === "PENDING" ? " · Review" : ""}{!item.read && <i />}</strong><small>{item.text}</small></span></button>)}</div><section className="message-detail"><div className="message-detail-head"><Avatar index={selectedReply} size="lg" /><div><span className="eyebrow">Just for You</span><h2>{activeReply.anonymous ? "Anonymous" : activeReply.sender?.displayName ?? "Reply"}</h2><small>{activeReply.moderationStatus === "PENDING" ? "Awaiting creator review and not public" : "Visible only to you and the sender"}</small></div><IconButton label="Message options"><Ellipsis /></IconButton></div><div className="message-bubble">{activeReply.text}</div><ReplyMediaAttachments mediaUrls={activeReply.mediaUrls} gifUrl={activeReply.gifUrl} /><div className="creator-safety-actions">{activeReply.moderationStatus === "REJECTED" && <button type="button" disabled={moderatingReplyId === activeReply.id} onClick={() => void controlReply(activeReply, "UNHIDE")}>Unhide reply</button>}<button type="button" disabled={moderatingReplyId === activeReply.id} onClick={() => void controlReply(activeReply, "REMOVE")}>Remove reply</button><button type="button" disabled={moderatingReplyId === activeReply.id || !activeReply.sender} onClick={() => void controlReply(activeReply, "BLOCK")}>Block sender</button><ReportDialog targetType="REPLY" targetId={activeReply.id} targetLabel="reply" triggerClassName="safety-report-inline" /></div>{activeReply.moderationStatus === "PENDING" && <div className="answer-note"><Shield /><span><strong>Creator-Curated review</strong><small>Approval makes this reply visible to the post audience. Rejection keeps it private.</small></span><button type="button" disabled={moderatingReplyId === activeReply.id} onClick={() => void moderateReply(activeReply, "APPROVED")}>Approve</button><button type="button" disabled={moderatingReplyId === activeReply.id} onClick={() => void moderateReply(activeReply, "REJECTED")}>Reject</button></div>}{activeReply.publicAnswerId ? <div className="answer-note"><Sparkles /><span><strong>Answered publicly</strong><small>The private sender remains hidden.</small></span><button type="button" onClick={() => window.location.assign(`/public-answers/${activeReply.publicAnswerId}`)}>View Public Answer</button></div> : activeReply.moderationStatus !== "APPROVED" ? <div className="answer-note answer-disabled"><Shield /><span><strong>Public Answer unavailable</strong><small>This reply must be approved before it can be used.</small></span><button type="button" disabled>Create Public Answer</button></div> : activeReply.allowPublicAnswer ? <div className="answer-note"><Sparkles /><span><strong>This sender allowed a Public Answer</strong><small>You can share selected text without revealing who sent it.</small></span><button type="button" onClick={openAnswer}>Create Public Answer</button></div> : <div className="answer-note answer-disabled"><Shield /><span><strong>Public Answer not permitted</strong><small>The sender did not grant permission to reuse this private reply publicly.</small></span><button type="button" disabled>Create Public Answer</button></div>}</section></div> : <EmptyState icon={<Lock />} title="Nothing in Just for You" body="Creator-only and Creator-Curated replies will appear here." />)}
    </div>
  );
}

function MyRepliesView({ replies }: { replies: MyReplyResponse[] }) {
  if (!replies.length) return <EmptyState icon={<MessageCircle />} title="Your Replies will show up here" body="Reply to a post to keep track of the conversation and any creator response." action="Browse Home" onAction={() => window.location.assign("/")} />;
  return <div className="my-replies-list">{replies.map((reply) => <article className="my-reply-card" key={reply.whisperId}><header><AvatarDisplay name={reply.creatorDisplayName ?? "Creator"} avatarUrl={reply.creatorAvatarUrl} size={44} borderRadius="50%" /><span><strong>{reply.creatorDisplayName ?? "Creator"}</strong><small>{new Date(reply.createdAt).toLocaleDateString()}</small></span><Link href={`/c/${reply.creatorId}/p/${reply.postId}`}>Open post</Link></header><div className="my-reply-sent"><small>Your Reply</small><p>{reply.message}</p></div>{reply.replyMessage ? <div className="creator-response"><Sparkles /><span><small>Creator response</small><p>{reply.replyMessage}</p></span></div> : <div className="reply-waiting"><MessageCircle /><span>No private response yet</span></div>}{reply.creatorReaction && <div className="reply-reaction">Creator reacted: <strong>{reply.creatorReaction.toLowerCase()}</strong></div>}{reply.stitchId && <Link className="btn btn-secondary btn-sm" href={`/public-answers/${reply.stitchId}`}>View Public Answer</Link>}</article>)}</div>;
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

  return <div className="private-inbox"><div className="message-list">{conversations.map((conversation, index) => <button type="button" key={conversation.otherUserId ?? conversation.message.id} className={conversation.otherUserId === otherUserId ? "active" : ""} onClick={() => setSelectedMessageId(conversation.message.id)}><Avatar index={index} size="md" /><span><strong>{conversation.displayName}{conversation.unread && <i />}</strong><small>{conversation.message.message}</small></span></button>)}</div><section className="message-detail"><div className="message-detail-head"><Avatar index={Math.max(conversations.findIndex((conversation) => conversation.otherUserId === otherUserId), 0)} size="lg" /><div><span className="eyebrow">Messages</span><h2>{otherDisplayName ?? "Message"}</h2><small>Private conversation</small></div><IconButton label="Message options"><Ellipsis /></IconButton></div><div className="message-thread" aria-live="polite">{threadMessages.map((message) => { const incoming = message.recipientCreatorId === creatorId; return <div className={`message-bubble ${incoming ? "incoming" : "outgoing"}`} key={message.id}><span>{message.message}</span><time>{new Date(message.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</time>{incoming && <ReportDialog targetType="DIRECT_MESSAGE" targetId={message.id} targetLabel="message" triggerClassName="message-report-action" triggerLabel="Report message" />}</div>; })}</div><form className="message-reply" onSubmit={sendReply}><input value={reply} onChange={(event) => setReply(event.target.value)} placeholder={`Reply to ${otherDisplayName ?? "this person"}...`} /><button className="gradient-cta" type="submit" disabled={!reply.trim() || sending}><Send /></button></form></section></div>;
}

function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

function creatorDisplayName(creatorId: string, directory: CreatorSearchResponse[]): string {
  return directory.find((creator) => creator.creatorId === creatorId)?.displayName ?? "Creator";
}

function ModalLayer({ modal, close, setModal, postDraft, setPostDraft, publishPost, notify, selectedReply, media, setMedia, busy, profile, setProfile, lightbox, selectedNotification, clipCreated }: { modal: Exclude<Modal, null | "sign-in">; close: () => void; setModal: (modal: Modal) => void; postDraft: string; setPostDraft: (v: string) => void; publishPost: () => void; notify: (v: string) => void; selectedReply: ReplyResponse | null; media: File[]; setMedia: (files: File[]) => void; busy: boolean; profile: CreatorProfileResponse | null; setProfile: (profile: CreatorProfileResponse) => void; lightbox: { url: string; title?: string } | null; selectedNotification: { title: string; body: string; kind: "activity" | "system" } | null; clipCreated: (clip: ClipResponse) => void }) {
  const title = { "create-menu": "Create", "create-post": "New Post", "create-clip": "New Clip", "edit-profile": "Edit profile", "public-answer": "Create a Public Answer", lightbox: lightbox?.title ?? "Media", "inbox-item": selectedNotification?.title ?? "Notification" }[modal];
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section className={`modal modal-${modal}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head"><div><span className="eyebrow">Whisper</span><h2 id="modal-title">{title}</h2></div><IconButton label="Close" onClick={close}><X /></IconButton></div>
        {modal === "create-menu" && <CreateMenu choose={setModal} creatorToolsEnabled={Boolean(profile?.creatorToolsEnabled)} />}
        {modal === "create-post" && <CarouselCreateModal draft={postDraft} setDraft={setPostDraft} publish={publishPost} media={media} setMedia={setMedia} busy={busy} />}
        {modal === "create-clip" && <div className="modal-body"><ClipComposer onCancel={close} onCreated={clipCreated} /></div>}
        {modal === "edit-profile" && <EditProfileModal close={close} notify={notify} profile={profile} setProfile={setProfile} />}
        {modal === "public-answer" && selectedReply && <PublicAnswerModal reply={selectedReply} close={close} notify={notify} />}
        {modal === "lightbox" && lightbox && <LightboxModal url={lightbox.url} title={lightbox.title} />}
        {modal === "inbox-item" && selectedNotification && <NotificationDetailModal item={selectedNotification} />}
      </section>
    </div>
  );
}

function CreateMenu({ choose, creatorToolsEnabled }: { choose: (modal: Modal) => void; creatorToolsEnabled: boolean }) {
  return <div className="modal-body create-menu"><button type="button" onClick={() => choose("create-post")}><span><ImageIcon /></span><strong>Post</strong><small>Share text, a photo, or a carousel</small></button><button type="button" onClick={() => choose("create-clip")}><span><Clapperboard /></span><strong>Clip</strong><small>Upload a short video up to 5 minutes</small></button><button type="button" onClick={() => window.location.assign(creatorToolsEnabled ? "/creator/live" : "/onboarding/creator")}><span><Radio /></span><strong>Go Live</strong><small>{creatorToolsEnabled ? "Start a real-time broadcast" : "Set up creator tools to host Live"}</small></button></div>;
}

function LightboxModal({ url, title }: { url: string; title?: string }) {
  return (
    <div className="modal-body lightbox-body">
      <MediaRenderer src={url} type={getMediaType(url)} alt={title ?? "Media"} className="lightbox-image" fallbackLabel={title ?? "Media unavailable"} />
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

function CarouselCreateModal({ draft, setDraft, publish, media, setMedia, busy }: { draft: string; setDraft: (v: string) => void; publish: () => void; media: File[]; setMedia: (files: File[]) => void; busy: boolean }) {
  const [mediaError, setMediaError] = useState("");
  const previewUrls = useMemo(() => media.map((file) => URL.createObjectURL(file)), [media]);
  useEffect(() => () => previewUrls.forEach(URL.revokeObjectURL), [previewUrls]);

  const selectMedia = (files: File[]) => {
    const supported = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
    if (files.some((file) => !supported.has(file.type))) return setMediaError("Choose JPG, PNG, GIF, or WebP images.");
    if (files.some((file) => file.size > 10 * 1024 * 1024)) return setMediaError("Each image must be 10 MB or smaller.");
    if (media.length + files.length > 10) return setMediaError("A carousel can contain up to 10 images.");
    setMediaError("");
    setMedia([...media, ...files]);
  };
  const moveMedia = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= media.length) return;
    const next = [...media];
    [next[index], next[target]] = [next[target], next[index]];
    setMedia(next);
  };

  return <div className="modal-body create-modal-body"><div className="modal-author"><Avatar index={0} size="md" /><span><strong>Member</strong><span><Globe2 />Everyone</span></span></div><textarea autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="What’s happening in your world?" rows={5} />{previewUrls.length > 0 && <div className="carousel-composer-preview">{previewUrls.map((url, index) => <div key={url}><MediaRenderer src={url} type="image" alt={`Selected image ${index + 1}`} /><span>{index + 1}</span><div><button type="button" disabled={index === 0} onClick={() => moveMedia(index, -1)} aria-label="Move image earlier"><ChevronLeft /></button><button type="button" disabled={index === media.length - 1} onClick={() => moveMedia(index, 1)} aria-label="Move image later"><ChevronRight /></button><button type="button" onClick={() => setMedia(media.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove image"><X /></button></div></div>)}</div>}<label className="upload-zone"><Upload /><span><strong>{media.length ? "Add more images" : "Add photos"}</strong><small>Up to 10 images · 10 MB each</small></span><input className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => selectMedia(Array.from(event.target.files ?? []))} /></label>{mediaError && <div className="upload-error" role="alert">{mediaError}</div>}<div className="modal-footer"><div>{media.length > 0 && <small>{media.length} image{media.length === 1 ? "" : "s"}</small>}</div><button className="gradient-cta" disabled={(!draft.trim() && media.length === 0) || busy} onClick={publish} type="button">{busy ? "Publishing…" : media.length ? "Upload & publish" : "Publish"}</button></div></div>;
}

function EditProfileModal({ close, notify, profile, setProfile }: { close: () => void; notify: (v: string) => void; profile: CreatorProfileResponse | null; setProfile: (profile: CreatorProfileResponse) => void }) {
  const [name, setName] = useState(profile?.displayName ?? ""); const [bio, setBio] = useState(profile?.bio ?? ""); const [saving, setSaving] = useState(false);
  const save = async () => { setSaving(true); try { const updated = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", { displayName: name, bio, tagline: profile?.tagline ?? null, avatarUrl: profile?.avatarUrl ?? null, coverImageUrl: profile?.coverImageUrl ?? null, topics: profile?.topics ?? null, whispersEnabled: profile?.whispersEnabled ?? true }); setProfile(updated); notify("Profile updated"); close(); } catch (error) { notify(error instanceof ApiError ? error.message : "Profile update failed"); } finally { setSaving(false); } };
  return <div className="modal-body form-body"><div className="edit-avatar"><Avatar index={0} size="xl" /></div><label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label><label>Bio<textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} /><small>{bio.length}/500</small></label><div className="modal-footer"><button className="secondary-cta" type="button" onClick={close}>Cancel</button><button className="gradient-cta" type="button" disabled={!name.trim() || saving} onClick={() => void save()}>{saving ? "Saving…" : "Save changes"}</button></div></div>;
}


function PublicAnswerModal({ reply, close, notify }: { reply: ReplyResponse; close: () => void; notify: (v: string) => void }) {
  const [answer, setAnswer] = useState(""); const [quotedText, setQuotedText] = useState(reply.text); const [publishing, setPublishing] = useState(false);
  const publish = async () => { setPublishing(true); try { await apiClient.post(`/api/v1/inbox/just-for-you/${reply.id}/public-answers`, { quotedText, response: answer.trim() }); window.dispatchEvent(new Event("storage")); notify("Public Answer published without sender identity"); close(); } catch (error) { notify(error instanceof ApiError ? error.message : "Public Answer could not be published"); } finally { setPublishing(false); } };
  return <div className="modal-body answer-modal"><div className="quoted-message"><Lock /><span><small>Public-safe selected text</small><textarea value={quotedText} onChange={(event) => setQuotedText(event.target.value)} rows={3} /></span></div><div className="identity-shield"><Shield /><p>The server response never contains the private sender’s identity.</p></div><label>Your public response<textarea autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Share your answer..." rows={5} /></label><div className="modal-footer"><button className="secondary-cta" type="button" onClick={close}>Cancel</button><button className="gradient-cta" type="button" disabled={!answer.trim() || !quotedText.trim() || publishing} onClick={() => void publish()}>{publishing ? "Publishing…" : "Publish Public Answer"}</button></div></div>;
}

function EmptyState({ icon, title, body, action, onAction }: { icon: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span>{icon}</span><h2>{title}</h2><p>{body}</p>{action && <button className="gradient-cta" type="button" onClick={onAction}>{action}</button>}</div>;
}

function FeedSkeleton({ label }: { label: string }) {
  return <div className="feed-skeleton" role="status" aria-label={label}>{Array.from({ length: 2 }, (_, index) => <div className="feed-skeleton-card" key={index}><span className="feed-skeleton-avatar" /><div><i /><i /></div><b /><b /><em /></div>)}</div>;
}
