"use client";

import { Check, LoaderCircle, RotateCcw, Search, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { FeedPreferencesResponse, TopicResponse } from "@/lib/types/api";

interface FeedControlsProps {
  close: () => void;
  changed: () => void;
  notify: (message: string) => void;
}

export default function FeedControls({ close, changed, notify }: FeedControlsProps) {
  const [preferences, setPreferences] = useState<FeedPreferencesResponse | null>(null);
  const [topics, setTopics] = useState<TopicResponse[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");
  const [reload, setReload] = useState(0);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [close]);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    Promise.all([
      apiClient.get<FeedPreferencesResponse>("/api/v1/feed/preferences", { signal: controller.signal }),
      apiClient.get<TopicResponse[]>(`/api/v1/topics?query=${encodeURIComponent(query)}&limit=40`, { signal: controller.signal }),
    ]).then(([nextPreferences, nextTopics]) => {
      setPreferences(nextPreferences);
      setTopics(nextTopics);
    }).catch((reason) => {
      if (!controller.signal.aborted) setError(reason instanceof ApiError ? reason.message : "Feed controls could not be loaded");
    });
    return () => controller.abort();
  }, [query, reload]);

  const updatePreferences = async (next: FeedPreferencesResponse) => {
    const previous = preferences;
    setPreferences(next);
    setSaving("preferences");
    try {
      setPreferences(await apiClient.put<FeedPreferencesResponse>("/api/v1/feed/preferences", next));
      changed();
    } catch (reason) {
      setPreferences(previous);
      notify(reason instanceof ApiError ? reason.message : "Feed preferences could not be saved");
    } finally {
      setSaving("");
    }
  };

  const changeTopic = async (topic: TopicResponse, action: "follow" | "unfollow" | "mute" | "unmute") => {
    setSaving(topic.id);
    try {
      if (action === "follow") await apiClient.put(`/api/v1/topics/${topic.id}/follow`);
      if (action === "unfollow") await apiClient.delete(`/api/v1/topics/${topic.id}/follow`);
      if (action === "mute") await apiClient.put(`/api/v1/feed/mutes/topics/${topic.id}`);
      if (action === "unmute") await apiClient.delete(`/api/v1/feed/mutes/topics/${topic.id}`);
      setReload((value) => value + 1);
      changed();
    } catch (reason) {
      notify(reason instanceof ApiError ? reason.message : "Topic preference could not be saved");
    } finally {
      setSaving("");
    }
  };

  const reset = async () => {
    setSaving("reset");
    try {
      await apiClient.delete("/api/v1/feed/preferences");
      notify("Feed preferences reset");
      setReload((value) => value + 1);
      changed();
    } catch (reason) {
      notify(reason instanceof ApiError ? reason.message : "Feed preferences could not be reset");
    } finally {
      setSaving("");
    }
  };

  return <div className="feed-controls-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><section ref={panelRef} tabIndex={-1} className="feed-controls-panel" role="dialog" aria-modal="true" aria-labelledby="feed-controls-title"><header><div><h2 id="feed-controls-title">Feed controls</h2><p>Tune what appears without hiding why it was recommended.</p></div><button type="button" onClick={close} aria-label="Close feed controls"><X /></button></header>{error ? <div className="feed-controls-error" role="alert"><p>{error}</p><button type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></div> : !preferences || !topics ? <div className="feed-controls-loading" role="status"><LoaderCircle /> Loading feed controls…</div> : <><div className="feed-control-toggles"><label><span><strong>Chronological preference</strong><small>Order For You by newest first.</small></span><input type="checkbox" checked={preferences.chronological} disabled={saving === "preferences"} onChange={(event) => void updatePreferences({ ...preferences, chronological: event.target.checked })} /></label><label><span><strong>Quiet mode</strong><small>Limit For You to creators and topics you chose.</small></span><input type="checkbox" checked={preferences.quietMode} disabled={saving === "preferences"} onChange={(event) => void updatePreferences({ ...preferences, quietMode: event.target.checked })} /></label></div><div className="topic-tuning"><div><h3>Topic tuning</h3><label><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find topics" aria-label="Find topics" /></label></div><div className="topic-list">{topics.length ? topics.map((topic) => <div key={topic.id}><span><strong>{topic.name}</strong><small>{topic.followerCount} following</small></span><div>{topic.muted ? <button type="button" disabled={saving === topic.id} onClick={() => void changeTopic(topic, "unmute")}><VolumeX /> Muted</button> : <><button type="button" className={topic.followed ? "selected" : ""} disabled={saving === topic.id} onClick={() => void changeTopic(topic, topic.followed ? "unfollow" : "follow")}>{topic.followed && <Check />}{topic.followed ? "Following" : "Follow"}</button><button type="button" disabled={saving === topic.id} onClick={() => void changeTopic(topic, "mute")} aria-label={`Mute ${topic.name}`}><VolumeX /></button></>}</div></div>) : <p>No topics match your search.</p>}</div></div><footer><button type="button" disabled={saving === "reset"} onClick={() => void reset()}><RotateCcw />{saving === "reset" ? "Resetting…" : "Reset preferences"}</button></footer></>}</section></div>;
}
