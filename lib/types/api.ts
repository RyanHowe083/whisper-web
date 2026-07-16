export interface WhisperResponse {
  id: string;
  creatorId: string;
  postId: string;
  fanIdentityId: string | null;
  fanDisplayName: string | null;
  fanAvatarUrl: string | null;
  message: string;
  status: string;
  replyMessage: string | null;
  creatorReaction: string | null;
  createdAt: string;
  repliedAt: string | null;
  reactedAt: string | null;
  stitchedAt: string | null;
}

export interface StitchResponse {
  id: string;
  creatorId: string;
  publicPrompt: string;
  publicResponse: string;
  published: boolean;
  createdAt: string;
  publishedAt: string | null;
}

export interface PostResponse {
  id: string;
  creatorId: string;
  title: string;
  content: string;
  mediaUrl: string | null;
  mediaUrls?: string[];
  published: boolean;
  createdAt: string;
  publishedAt: string | null;
  conversationMode: ConversationMode;
  audience: PostAudience;
  scheduledAt: string | null;
}

export interface RepostCreatorResponse {
  id: string;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  verified: boolean;
}

export interface RepostResponse {
  id: string;
  repostedAt: string;
  originalPost: PostResponse;
  originalCreator: RepostCreatorResponse;
}

export type ConversationMode = "PUBLIC" | "JUST_CREATOR" | "CREATOR_CURATED" | "FOLLOWERS_ONLY" | "FRIENDS_ONLY" | "TOP_8_ONLY" | "SUPPORTERS_ONLY" | "DISABLED";

export type PostAudience = "PUBLIC" | "FOLLOWERS" | "FRIENDS" | "TOP_8" | "SUPPORTERS";

export interface ReplyResponse {
  id: string;
  postId: string;
  parentReplyId: string | null;
  text: string;
  visibility: "PUBLIC" | "CREATOR_ONLY";
  sender: { userId: string; displayName: string | null; avatarUrl: string | null } | null;
  anonymous: boolean;
  allowPublicAnswer: boolean;
  reactionCount: number;
  createdAt: string;
  updatedAt: string | null;
  read: boolean;
  publicAnswerId: string | null;
  mediaUrls: string[];
  gifUrl: string | null;
  moderationStatus: "APPROVED" | "PENDING" | "REJECTED";
}

export interface CreatorProfileResponse {
  id: string;
  displayName: string;
  bio: string;
  tagline: string | null;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  verified: boolean;
  whispersEnabled: boolean;
  createdAt: string;
  followedByCurrentUser: boolean | null;
  topics: string | null;
  postCount?: number;
  followerCount?: number;
  followingCount?: number;
  username?: string;
  creatorToolsEnabled?: boolean;
}

export interface PostCreateRequest {
  title: string;
  content: string;
  mediaUrl?: string;
  conversationMode: ConversationMode;
  audience: PostAudience;
}

export interface MyReplyResponse {
  whisperId: string;
  creatorId: string;
  creatorDisplayName: string | null;
  creatorAvatarUrl: string | null;
  postId: string;
  status: string;
  message: string;
  createdAt: string;
  creatorReaction: string | null;
  reactedAt: string | null;
  replyMessage: string | null;
  repliedAt: string | null;
  stitchId: string | null;
  stitchedAt: string | null;
}

export interface AuthResponse {
  token: string;
  userId: string;
  creatorId: string | null;
  role: string;
}

export interface DemoContextResponse {
  creatorId: string;
  userId: string;
  postIds: string[];
  firstPostId: string;
  creatorProfileUrl: string;
  firstPostUrl: string;
  creatorInboxUrl: string;
  creatorPostsUrl: string;
  creatorStitchedUrl: string;
  fanInboxUrl: string;
  namedFans: Record<string, string>;
}

export interface CreatorSearchResponse {
  creatorId: string;
  displayName: string;
  bio: string | null;
  tagline: string | null;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  whispersEnabled: boolean;
  followedByCurrentUser: boolean | null;
}

export interface LiveSessionResponse {
  id: string;
  creatorId: string;
  title: string;
  description: string | null;
  externalStreamUrl: string | null;
  status: string;
  whisperCount: number;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  recordingStatus: string | null;
  recordingMediaId: string | null;
  savedPostId: string | null;
  processingProgress: number;
  playbackUrl: string | null;
  recordingError: string | null;
  recordingEnabled: boolean;
  recordingDurationSeconds: number | null;
  anonymousQuestionsAllowed: boolean;
  questionSlowModeSeconds: number;
}

export interface LiveWhisperResponse {
  id: string;
  liveSessionId: string;
  message: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  category: string;
  moderationState: string;
  anonymous: boolean;
  publicAnswerConsent: boolean;
  clipConsent: boolean;
  canRespondPrivately: boolean;
  pinned: boolean;
  privateResponseSent: boolean;
  privateResponseSentAt: string | null;
  receiptToken: string | null;
}

export interface ClipResponse {
  id: string;
  sourceCreatorId: string;
  createdByClipperId: string;
  sourceLiveSessionId: string | null;
  title: string;
  caption: string | null;
  status: string;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  publishedAt: string | null;
  startTimeSeconds: number | null;
  endTimeSeconds: number | null;
  durationSeconds: number | null;
  sourceType?: "DIRECT_UPLOAD" | "LIVE_REPLAY";
  creatorDisplayName?: string | null;
  creatorAvatarUrl?: string | null;
  viewCount?: number;
}

export interface UploadMediaResponse {
  publicUrl: string;
}

export interface ModerationFlagItem {
  id: string;
  contentId: string;
  contentType: string;
  reportedBy: string | null;
  targetAuthorId: string | null;
  reason: string;
  status: string;
  moderationStatus: string;
  notes: string | null;
  details: string | null;
  priority: number;
  reporterCount: number;
  automatedScore: number | null;
  automatedProvider: string | null;
  previewSuppressed: boolean;
  preview: string | null;
  targetCreatedAt: string | null;
  priorActions: ModerationActionItem[];
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ModerationActionItem {
  id: string;
  actorUserId: string;
  action: string;
  reason: string;
  previousStatus: string;
  newStatus: string;
  notes: string | null;
  createdAt: string;
}

export type ModerationTargetType = "POST" | "REPLY" | "PUBLIC_ANSWER" | "CLIP" | "LIVE_SESSION" | "LIVE_QUESTION" | "PROFILE" | "DIRECT_MESSAGE" | "MEDIA_ASSET";

export type ReportReason = "SPAM" | "HARASSMENT" | "HATE" | "SEXUAL_CONTENT" | "VIOLENCE" | "SELF_HARM" | "ILLEGAL_ACTIVITY" | "CHILD_SAFETY" | "NON_CONSENSUAL_INTIMATE_CONTENT" | "COPYRIGHT" | "IMPERSONATION" | "PRIVATE_INFORMATION" | "OTHER";

export interface ContentReportReceiptResponse {
  id: string;
  status: "RECEIVED";
  createdAt: string;
}

export interface AdminSessionResponse {
  userId: string;
  role: "ADMIN" | "MODERATOR";
}

export interface NotificationResponse {
  id: string;
  type: string;
  title: string;
  body: string | null;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  read: boolean;
  createdAt: string;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface FeedItemResponse {
  itemId: string;
  itemType: string;
  creatorId: string;
  creatorDisplayName: string | null;
  creatorAvatarUrl: string | null;
  title: string | null;
  previewText: string | null;
  mediaPreviewUrl: string | null;
  mediaUrls?: string[];
  createdAt: string;
  rankReasonLabel: string | null;
  rankReasonCode: "YOUR_POST" | "FOLLOW_CREATOR" | "FOLLOW_TOPIC" | "SIMILAR_LIKES" | "CREATOR_DISCOVERY" | null;
  actionLabel: string | null;
  destinationUrl: string | null;
  promoted: boolean;
  conversationMode: ConversationMode | null;
  audience: PostAudience | null;
  originalPostId?: string | null;
  reposterCreatorId?: string | null;
  reposterDisplayName?: string | null;
  reposterAvatarUrl?: string | null;
}

export interface FeedPageResponse {
  items: FeedItemResponse[];
  nextCursor: string | null;
}

export type FeedScope = "for-you" | "following" | "topics";

export interface FeedPreferencesResponse {
  chronological: boolean;
  quietMode: boolean;
}

export interface TopicResponse {
  id: string;
  slug: string;
  name: string;
  followed: boolean;
  muted: boolean;
  followerCount: number;
}

export interface ProfileListUserResponse {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  verified: boolean;
  followedByViewer: boolean;
  mutualFollow: boolean;
}

export interface ProfileListPageResponse {
  items: ProfileListUserResponse[];
  nextCursor: string | null;
}

export interface CreatorTopEightMemberResponse {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  position: number;
  locked: boolean;
  publicOptIn: boolean;
  follower: boolean;
  activeSupporter: boolean;
  signalScore: number;
  recommendationReason: string;
}

export interface CreatorTopEightResponse {
  version: number;
  publicEnabled: boolean;
  monthlySuggestionsEnabled: boolean;
  automaticRotationEnabled: boolean;
  lastRotatedAt: string | null;
  members: CreatorTopEightMemberResponse[];
}

export interface CreatorTopEightCandidateResponse extends Omit<CreatorTopEightMemberResponse, "position"> {
  currentMember: boolean;
  position: number | null;
}

export interface CreatorTopEightCandidatePageResponse {
  items: CreatorTopEightCandidateResponse[];
  nextCursor: string | null;
}

export interface PublicCreatorTopEightMemberResponse {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  position: number;
  creatorProfileId: string | null;
}

export interface InboxUnreadCountsResponse {
  activity: number;
  justForYou: number;
  system: number;
  total: number;
}

export interface SavedPostsPageResponse {
  items: PostResponse[];
  nextCursor: string | null;
}

export interface ReplyMediaUploadResponse {
  mediaId: string;
  url: string;
  status: string;
}

export interface GifSearchItemResponse {
  id: string;
  title: string;
  previewUrl: string;
  mediaUrl: string;
}

export interface PublicAnswerResponse {
  id: string;
  creatorId: string;
  sourcePostId: string | null;
  quotedText: string;
  response: string;
  createdAt: string;
  updatedAt: string | null;
  helpfulCount: number;
  notHelpfulCount: number;
  viewerHelpful: boolean | null;
  similarReplyCount: number;
}

export type SignalCategory = "QUESTIONS" | "STORIES" | "ADVICE_REQUESTS" | "CRITICISM" | "REPEATED_THEMES" | "POTENTIALLY_HARMFUL" | "OTHER";
export type SignalClusterStatus = "OPEN" | "REVIEWED" | "ARCHIVED" | "ANSWERED";
export type SignalInboxSort = "VOLUME" | "RECENCY" | "URGENCY" | "UNANSWERED";
type ReplyVisibility = "PUBLIC" | "CREATOR_ONLY";

export interface SignalReplyExampleResponse {
  replyId: string;
  postId: string;
  message: string;
  visibility: ReplyVisibility;
  conversationMode: ConversationMode;
  publicAnswerAllowed: boolean;
  createdAt: string;
}

export interface SignalClusterResponse {
  id: string;
  category: SignalCategory;
  representativeText: string;
  replyCount: number;
  publicAnswerEligibleReplyCount: number;
  publicAnswerBlockReason: string | null;
  confidence: number;
  lowConfidence: boolean;
  classifierVersion: string;
  status: SignalClusterStatus;
  assignedModeratorUserId: string | null;
  publicAnswerId: string | null;
  postIds: string[];
  representativeExamples: SignalReplyExampleResponse[];
  latestReplyAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface SignalInboxPageResponse {
  clusters: SignalClusterResponse[];
  nextCursor: string | null;
}

export interface DirectMessageResponse {
  id: string;
  senderId: string;
  senderDisplayName: string | null;
  recipientCreatorId: string | null;
  recipientUserId: string | null;
  recipientDisplayName: string | null;
  message: string;
  read: boolean;
  createdAt: string;
  readAt: string | null;
}

