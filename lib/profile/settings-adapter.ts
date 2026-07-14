import { apiClient } from "@/lib/api/client";
import type { CreatorProfileResponse, UploadMediaResponse } from "@/lib/types/api";

export interface ProfileSettingsDraft {
  displayName: string;
  username: string;
  tagline: string;
  bio: string;
  topics: string;
  avatarUrl: string;
  coverImageUrl: string;
  allowReplies: boolean;
}

export async function loadProfileSettings(): Promise<{ profile: CreatorProfileResponse; draft: ProfileSettingsDraft }> {
  const profile = await apiClient.get<CreatorProfileResponse>("/api/creator/profile");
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
  return profile;
}

export function clearLocalDemoData() {
  Object.keys(localStorage).filter((key) => key.startsWith("whisper_")).forEach((key) => localStorage.removeItem(key));
  window.dispatchEvent(new Event("storage"));
}
