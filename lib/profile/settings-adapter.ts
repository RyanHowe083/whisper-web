import { apiClient } from "@/lib/api/client";
import type { CreatorProfileResponse, UploadMediaResponse } from "@/lib/types/api";

export type ReplyPermission = "EVERYONE" | "FOLLOWERS" | "FOLLOWING" | "NO_ONE";
export type ReplyBehavior = "PRIVATE" | "PUBLIC_AFTER_APPROVAL";
export type SenderAttribution = "NEVER" | "WITH_PERMISSION" | "ALWAYS";

export interface ProfilePreferences {
  replyPermission: ReplyPermission;
  defaultReplyBehavior: ReplyBehavior;
  showPublicAnswersOnProfile: boolean;
  showPublicAnswersInFeed: boolean;
  senderAttribution: SenderAttribution;
  privateAccount: boolean;
  hideFollowerList: boolean;
  hideFollowingList: boolean;
  autoplayVideos: boolean;
  mutedAutoplay: boolean;
  reduceMotion: boolean;
  saveLiveStreams: boolean;
  saveStreamAsPost: boolean;
  createClipsFromReplay: boolean;
}

export interface ProfileSettingsDraft extends ProfilePreferences {
  displayName: string;
  username: string;
  tagline: string;
  bio: string;
  topics: string;
  avatarUrl: string;
  coverImageUrl: string;
  allowReplies: boolean;
}

const storageKey = "whisper_profile_preferences_v1";

const defaultPreferences: ProfilePreferences = {
  replyPermission: "EVERYONE",
  defaultReplyBehavior: "PRIVATE",
  showPublicAnswersOnProfile: true,
  showPublicAnswersInFeed: true,
  senderAttribution: "NEVER",
  privateAccount: false,
  hideFollowerList: false,
  hideFollowingList: false,
  autoplayVideos: true,
  mutedAutoplay: true,
  reduceMotion: false,
  saveLiveStreams: true,
  saveStreamAsPost: false,
  createClipsFromReplay: true,
};

function loadPreferences(): ProfilePreferences {
  if (typeof window === "undefined") return defaultPreferences;
  try {
    return { ...defaultPreferences, ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") as Partial<ProfilePreferences> };
  } catch {
    return defaultPreferences;
  }
}

export async function loadProfileSettings(): Promise<{ profile: CreatorProfileResponse; draft: ProfileSettingsDraft }> {
  const profile = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
  const preferences = loadPreferences();
  return {
    profile,
    draft: {
      displayName: profile.displayName,
      username: profile.username ?? "",
      tagline: profile.tagline ?? "",
      bio: profile.bio ?? "",
      topics: profile.topics ?? "",
      avatarUrl: profile.avatarUrl ?? "",
      coverImageUrl: profile.coverImageUrl ?? "",
      allowReplies: profile.whispersEnabled,
      ...preferences,
    },
  };
}

export async function saveProfileSettings(draft: ProfileSettingsDraft, avatarFile?: File | null, coverFile?: File | null): Promise<CreatorProfileResponse> {
  let avatarUrl = draft.avatarUrl || null;
  let coverImageUrl = draft.coverImageUrl || null;
  if (avatarFile) avatarUrl = (await apiClient.upload<UploadMediaResponse>("/api/creator/profile/avatar", avatarFile)).publicUrl;
  if (coverFile) coverImageUrl = (await apiClient.upload<UploadMediaResponse>("/api/creator/profile/cover", coverFile)).publicUrl;
  const profile = await apiClient.patch<CreatorProfileResponse>("/api/creator/profile", {
    displayName: draft.displayName.trim(),
    tagline: draft.tagline.trim() || null,
    bio: draft.bio.trim() || null,
    topics: draft.topics.trim() || null,
    avatarUrl,
    coverImageUrl,
    whispersEnabled: draft.allowReplies,
  });
  const preferences: ProfilePreferences = {
    replyPermission: draft.replyPermission,
    defaultReplyBehavior: draft.defaultReplyBehavior,
    showPublicAnswersOnProfile: draft.showPublicAnswersOnProfile,
    showPublicAnswersInFeed: draft.showPublicAnswersInFeed,
    senderAttribution: draft.senderAttribution,
    privateAccount: draft.privateAccount,
    hideFollowerList: draft.hideFollowerList,
    hideFollowingList: draft.hideFollowingList,
    autoplayVideos: draft.autoplayVideos,
    mutedAutoplay: draft.mutedAutoplay,
    reduceMotion: draft.reduceMotion,
    saveLiveStreams: draft.saveLiveStreams,
    saveStreamAsPost: draft.saveStreamAsPost,
    createClipsFromReplay: draft.createClipsFromReplay,
  };
  localStorage.setItem(storageKey, JSON.stringify(preferences));
  return profile;
}

export function clearLocalDemoData() {
  Object.keys(localStorage).filter((key) => key.startsWith("whisper_")).forEach((key) => localStorage.removeItem(key));
  window.dispatchEvent(new Event("storage"));
}
