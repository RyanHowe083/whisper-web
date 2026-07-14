"use client";

import { LogOut, Trash2 } from "lucide-react";
import ProfileMediaControl from "@/components/settings/ProfileMediaControl";
import { SettingsCard, ToggleSetting } from "@/components/settings/SettingsControls";
import type { ProfileSettingsDraft } from "@/lib/profile/settings-adapter";

type Update = <K extends keyof ProfileSettingsDraft>(key: K, value: ProfileSettingsDraft[K]) => void;

export function ProfileIdentitySection({ draft, avatarPreview, coverPreview, update, setAvatarFile, setCoverFile }: { draft: ProfileSettingsDraft; avatarPreview: string; coverPreview: string; update: Update; setAvatarFile: (file: File | null) => void; setCoverFile: (file: File | null) => void }) {
  return <SettingsCard title="Profile identity" description="Shape how your profile appears throughout the app."><div className="settings-fields two-column"><label><span>Display name</span><input value={draft.displayName} onChange={(event) => update("displayName", event.target.value)} maxLength={100} /></label><label><span>Username / handle</span><input value={draft.username} disabled /><small>Handle changes are not available yet.</small></label></div><div className="settings-fields"><label><span>Tagline</span><input value={draft.tagline} onChange={(event) => update("tagline", event.target.value)} maxLength={200} placeholder="A concise line about your work" /></label><label><span>Bio</span><textarea value={draft.bio} onChange={(event) => update("bio", event.target.value)} maxLength={500} rows={4} placeholder="Tell people what you make and care about." /></label><label><span>Interests / topics</span><input value={draft.topics} onChange={(event) => update("topics", event.target.value)} maxLength={500} placeholder="music, writing, live sessions" /><small>Separate topics with commas.</small></label></div><div className="settings-media-stack"><ProfileMediaControl label="Profile photo" description="Square images work best." value={avatarPreview} shape="avatar" onFile={setAvatarFile} onRemove={() => { setAvatarFile(null); update("avatarUrl", ""); }} /><ProfileMediaControl label="Cover photo" description="Use a wide image with room around the subject." value={coverPreview} shape="cover" onFile={setCoverFile} onRemove={() => { setCoverFile(null); update("coverImageUrl", ""); }} /></div><details className="settings-advanced"><summary>Advanced image URLs</summary><div className="settings-fields"><label><span>Profile photo URL</span><input value={draft.avatarUrl} onChange={(event) => { setAvatarFile(null); update("avatarUrl", event.target.value); }} placeholder="https://" /></label><label><span>Cover photo URL</span><input value={draft.coverImageUrl} onChange={(event) => { setCoverFile(null); update("coverImageUrl", event.target.value); }} placeholder="https://" /></label></div></details></SettingsCard>;
}

export function ReplySettingsSection({ draft, update }: { draft: ProfileSettingsDraft; update: Update }) {
  return <SettingsCard title="Replies" description="Control whether people can respond to your posts."><ToggleSetting label="Allow Replies" description="When this is off, every new Reply path is closed. Existing Replies stay available." checked={draft.allowReplies} onChange={(value) => update("allowReplies", value)} /></SettingsCard>;
}

export function AccountSettingsSection({ signingOut, onSignOut }: { signingOut: boolean; onSignOut: () => void }) {
  return <SettingsCard title="Account" description="Manage your current session."><button className="btn btn-secondary settings-signout" type="button" disabled={signingOut} onClick={onSignOut}><LogOut />{signingOut ? "Signing out…" : "Sign out"}</button></SettingsCard>;
}

export function DangerZoneSection({ onClear }: { onClear: () => void }) {
  return <SettingsCard title="Local development data" description="This only affects this browser." tone="danger"><div className="danger-action"><Trash2 /><span><strong>Clear local demo data</strong><small>Remove development identity and locally cached demo state from this browser.</small></span><button className="btn btn-danger btn-sm" type="button" onClick={onClear}>Clear data</button></div></SettingsCard>;
}
