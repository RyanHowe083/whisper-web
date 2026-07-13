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

export interface FanInboxItemResponse {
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
  published: boolean;
  createdAt: string;
  publishedAt: string | null;
}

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
}

export interface PublicAnswerResponse {
  id: string;
  creatorId: string;
  sourcePostId: string | null;
  quotedText: string;
  response: string;
  createdAt: string;
  updatedAt: string | null;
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
}

export interface WhisperCreateRequest {
  postId: string;
  message: string;
}

export interface PostCreateRequest {
  title: string;
  content: string;
  mediaUrl?: string;
}

export interface AuthResponse {
  token: string;
  userId: string;
  creatorId: string | null;
  role: string;
}

export interface FanIdentityResponse {
  id: string;
  userId: string;
  creatorId: string;
  mode: string;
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

export interface HealthResponse {
  status: string;
}

export interface ApiErrorResponse {
  code: string;
  message: string;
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

export interface TopFanSummary {
  rank: number;
  fanId: string;
  displayName: string;
  avatarUrl: string | null;
  signalScore: number;
  rollingSignalScore30d: number;
  rollingSignalScore90d: number;
  lifetimeSignalScore: number;
  whispersSent: number;
  repliesReceived: number;
  stitchedWhispers: number;
  whispersRecognized: number;
  featuredLivePrompts: number;
  lastPositiveEngagementAt: string | null;
  lastInteractionAt: string | null;
  payoutEligible: boolean;
  publicSupporterOptIn: boolean;
}

export interface PublicTopFanSummary {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  rank: number;
  signalLabel: string;
  creatorId?: string | null;
}

export interface CircleResponse {
  id: string;
  creatorId: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  active: boolean;
  futurePaid: boolean;
  memberCount: number;
  createdAt: string;
}

export interface CircleMemberResponse {
  membershipId: string;
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: string;
  status: string;
  joinedAt: string;
}

export interface FanCircleResponse {
  circleId: string;
  creatorId: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  active: boolean;
  joinedAt: string;
}

export interface CircleResponseItem {
  id: string;
  circleId: string;
  postId: string | null;
  fanIdentityId: string | null;
  message: string;
  visibilityMode: string;
  createdAt: string;
}

export interface FanSummaryResponse {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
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
}

export interface LiveWhisperResponse {
  id: string;
  liveSessionId: string;
  message: string;
  status: string;
  createdAt: string;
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
}

export interface EntitlementResponse {
  id: string;
  userId: string;
  type: string;
  resourceId: string | null;
  status: string;
  grantedAt: string;
  expiresAt: string | null;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  publicUrl: string;
}

export interface ClipPerformanceResponse {
  clipId: string;
  totalViews: number;
  uniqueViewerCount: number;
  shareCount: number;
}

export interface ClipperAssignmentResponse {
  creatorId: string;
  creatorDisplayName: string | null;
  creatorAvatarUrl: string | null;
  role: string;
  active: boolean;
}

export interface UploadMediaResponse {
  publicUrl: string;
}

export interface ViewerCountResponse {
  sessionId: string;
  viewerCount: number;
}

export interface ModerationFlagItem {
  id: string;
  contentId: string;
  contentType: string;
  reportedBy: string;
  reason: string;
  status: string;
  notes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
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

export interface MediaAssetResponse {
  assetId: string;
  uploadUrl: string;
  publicUrl: string;
}

export interface UserSummaryResponse {
  id: string;
  email: string;
  role: string;
  suspended: boolean;
  emailVerified: boolean;
  createdAt: string;
}

export interface FollowStatusResponse {
  userId: string;
  creatorId: string;
  following: boolean;
  followedAt: string | null;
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
  createdAt: string;
  rankReasonLabel: string | null;
  actionLabel: string | null;
  destinationUrl: string | null;
  promoted: boolean;
}

export interface FeedPageResponse {
  items: FeedItemResponse[];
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

