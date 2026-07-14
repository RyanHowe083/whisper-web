"use client";

import { CheckCircle2, RotateCcw, Save } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import AppHeader from "@/components/AppHeader";
import ErrorBanner from "@/components/ErrorBanner";
import LoadingSpinner from "@/components/LoadingSpinner";
import PublicProfilePreview from "@/components/settings/PublicProfilePreview";
import { AccountSettingsSection, DangerZoneSection, PlaybackSettingsSection, PrivacySettingsSection, ProfileIdentitySection, PublicAnswerSettingsSection, ReplySettingsSection } from "@/components/settings/SettingsSections";
import { ApiError } from "@/lib/api/client";
import { logout } from "@/lib/identity/auth";
import { clearLocalDemoData, loadProfileSettings, saveProfileSettings, type ProfileSettingsDraft } from "@/lib/profile/settings-adapter";
import type { CreatorProfileResponse } from "@/lib/types/api";

function useObjectUrl(file: File | null) {
  const url = useMemo(() => file ? URL.createObjectURL(file) : "", [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

export default function CreatorSettingsPage() {
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [draft, setDraft] = useState<ProfileSettingsDraft | null>(null);
  const [baseline, setBaseline] = useState<ProfileSettingsDraft | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const avatarObjectUrl = useObjectUrl(avatarFile);
  const coverObjectUrl = useObjectUrl(coverFile);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const loaded = await loadProfileSettings();
      setProfile(loaded.profile);
      setDraft(loaded.draft);
      setBaseline(loaded.draft);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Settings could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const dirty = useMemo(() => Boolean(draft && baseline && (JSON.stringify(draft) !== JSON.stringify(baseline) || avatarFile || coverFile)), [avatarFile, baseline, coverFile, draft]);
  const update = useCallback(<K extends keyof ProfileSettingsDraft>(key: K, value: ProfileSettingsDraft[K]) => setDraft((current) => current ? { ...current, [key]: value } : current), []);

  const discard = () => {
    setDraft(baseline);
    setAvatarFile(null);
    setCoverFile(null);
    setError("");
    setSuccess("");
  };

  const save = async () => {
    if (!draft || !dirty || !draft.displayName.trim()) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updatedProfile = await saveProfileSettings(draft, avatarFile, coverFile);
      const next = { ...draft, displayName: updatedProfile.displayName, username: updatedProfile.username ?? draft.username, avatarUrl: updatedProfile.avatarUrl ?? "", coverImageUrl: updatedProfile.coverImageUrl ?? "" };
      setProfile(updatedProfile);
      setDraft(next);
      setBaseline(next);
      setAvatarFile(null);
      setCoverFile(null);
      setSuccess("Profile settings saved.");
      window.setTimeout(() => setSuccess(""), 3500);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Profile settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    if (!window.confirm("Sign out of your account?")) return;
    setSigningOut(true);
    try {
      await logout();
      window.location.replace("/login");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Sign out could not be completed.");
      setSigningOut(false);
    }
  };

  const clearDemoData = () => {
    if (!window.confirm("Clear local demo data from this browser?")) return;
    clearLocalDemoData();
    window.location.replace("/login");
  };

  if (loading) return <><AppHeader /><main className="settings-page"><LoadingSpinner /></main></>;
  if (!draft || !profile) return <><AppHeader /><main className="settings-page"><ErrorBanner message={error || "Settings are unavailable."} onRetry={load} /></main></>;

  const avatarPreview = avatarObjectUrl || draft.avatarUrl;
  const coverPreview = coverObjectUrl || draft.coverImageUrl;

  return <><AppHeader /><main className="settings-page"><header className="settings-page-header"><span>Creator settings</span><h1>Profile & preferences</h1><p>Manage your public identity, Replies, privacy, playback, and account controls.</p></header>{error && <div className="settings-feedback"><ErrorBanner message={error} /></div>}{success && <div className="settings-success" role="status"><CheckCircle2 />{success}</div>}<div className="settings-layout"><div className="settings-main"><ProfileIdentitySection draft={draft} avatarPreview={avatarPreview} coverPreview={coverPreview} update={update} setAvatarFile={setAvatarFile} setCoverFile={setCoverFile} /><ReplySettingsSection draft={draft} update={update} /><PublicAnswerSettingsSection draft={draft} update={update} /><PrivacySettingsSection draft={draft} update={update} /><PlaybackSettingsSection draft={draft} update={update} /><AccountSettingsSection signingOut={signingOut} onSignOut={() => void signOut()} /><DangerZoneSection onClear={clearDemoData} /></div><PublicProfilePreview creatorId={profile.id} profile={profile} draft={draft} avatarPreview={avatarPreview} coverPreview={coverPreview} /></div>{dirty && <div className="settings-save-bar"><div><strong>Unsaved changes</strong><span>Your updates stay private until you save.</span></div><button className="btn btn-secondary" type="button" onClick={discard} disabled={saving}><RotateCcw />Discard</button><button className="btn btn-primary" type="button" onClick={() => void save()} disabled={saving || !draft.displayName.trim()}><Save />{saving ? "Saving…" : "Save Profile"}</button></div>}</main></>;
}
