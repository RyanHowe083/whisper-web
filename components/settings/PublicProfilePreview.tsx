import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import AvatarDisplay from "@/components/AvatarDisplay";
import { ImageMedia } from "@/components/media/MediaRenderer";
import type { CreatorProfileResponse } from "@/lib/types/api";
import type { ProfileSettingsDraft } from "@/lib/profile/settings-adapter";

export default function PublicProfilePreview({ creatorId, profile, draft, avatarPreview, coverPreview }: { creatorId: string; profile: CreatorProfileResponse; draft: ProfileSettingsDraft; avatarPreview: string; coverPreview: string }) {
  const topics = draft.topics.split(",").map((topic) => topic.trim()).filter(Boolean).slice(0, 5);
  return <aside className="profile-preview-column"><div className="profile-preview-heading"><div><span>Live preview</span><h2>Public profile</h2></div><Link href={`/c/${encodeURIComponent(creatorId)}`}>Preview public profile <ArrowUpRight /></Link></div><section className="profile-preview-card"><div className="preview-cover">{coverPreview && <ImageMedia src={coverPreview} alt="Cover preview" fallbackLabel="Cover unavailable" />}</div><div className="preview-profile-body"><AvatarDisplay name={draft.displayName || "Creator"} avatarUrl={avatarPreview} size={86} borderRadius="50%" border="4px solid var(--panel)" /><h3>{draft.displayName || "Display name"}{profile.verified && <Check />}</h3><span>@{draft.username || "handle"}</span>{draft.tagline && <strong>{draft.tagline}</strong>}<p>{draft.bio || "Your bio will appear here."}</p>{topics.length > 0 && <div className="preview-topics">{topics.map((topic) => <span key={topic}>{topic}</span>)}</div>}<div className="preview-counts"><span><strong>{profile.followerCount ?? 0}</strong> followers</span><span><strong>{profile.followingCount ?? 0}</strong> following</span></div></div></section></aside>;
}
