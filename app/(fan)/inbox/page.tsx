"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import type { FanInboxItemResponse, NotificationResponse } from "@/lib/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import TimeDisplay from "@/components/TimeDisplay";
import AvatarDisplay from "@/components/AvatarDisplay";
import Icon from "@/components/Icon";

type Section = "activity" | "private" | "system";

export default function InboxPage() {
  const [section, setSection] = useState<Section>("activity");
  const [messages, setMessages] = useState<FanInboxItemResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [inbox, activity] = await Promise.all([
        apiClient.get<FanInboxItemResponse[]>("/api/fan/inbox"),
        apiClient.get<NotificationResponse[]>("/api/fan/notifications").catch(() => []),
      ]);
      setMessages(inbox);
      setNotifications(activity);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Inbox could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  const visibleNotifications = notifications.filter((item) => section === "system" ? item.type.includes("SYSTEM") : !item.type.includes("SYSTEM"));

  return (
    <div className="page-wrap-wide">
      <header style={{ marginBottom: 24 }}><p className="label-micro" style={{ color: "var(--purple)", marginBottom: 7 }}>Your updates</p><h1 className="page-title" style={{ marginBottom: 7 }}>Inbox</h1><p style={{ color: "var(--muted)" }}>Activity, creator-only responses, and account notices in one calm place.</p></header>
      {error && <div style={{ marginBottom: 18 }}><ErrorBanner message={error} onRetry={load} /></div>}
      <div className="surface" style={{ overflow: "hidden" }}>
        <div className="tabs" role="tablist" aria-label="Inbox sections">
          <button role="tab" aria-selected={section === "activity"} className={`tab ${section === "activity" ? "active" : ""}`} onClick={() => setSection("activity")}>Activity</button>
          <button role="tab" aria-selected={section === "private"} className={`tab ${section === "private" ? "active" : ""}`} onClick={() => setSection("private")}>Just for You</button>
          <button role="tab" aria-selected={section === "system"} className={`tab ${section === "system" ? "active" : ""}`} onClick={() => setSection("system")}>System</button>
        </div>
        <section aria-live="polite">
          {section === "private" ? messages.length === 0 ? <EmptyState message="No creator responses yet" sub="Private responses and links to anonymous Public Answers will appear here." /> : messages.map((item) => <article key={item.whisperId} style={{ padding: 20, borderBottom: "1px solid var(--border)", display: "flex", gap: 14 }}><AvatarDisplay name={item.creatorDisplayName ?? "Creator"} avatarUrl={item.creatorAvatarUrl} size={44} borderRadius="50%" /><div style={{ flex: 1, minWidth: 0 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><strong>{item.creatorDisplayName ?? "Creator"}</strong><TimeDisplay iso={item.createdAt} /></div><p style={{ color: "var(--slate)", margin: "7px 0" }}>{item.message}</p>{item.replyMessage && <div className="privacy-lock"><Icon name="lock" width={18} /><span><strong>Private response</strong><br />{item.replyMessage}</span></div>}{item.stitchId && <Link href={`/c/${item.creatorId}/stitched`} className="btn btn-secondary btn-sm" style={{ marginTop: 10 }}>View Public Answer</Link>}</div></article>) : visibleNotifications.length === 0 ? <EmptyState message={section === "system" ? "No system notices" : "No recent activity"} sub="You are all caught up." /> : visibleNotifications.map((item) => <article key={item.id} style={{ padding: 20, borderBottom: "1px solid var(--border)", display: "flex", gap: 12, opacity: item.read ? .72 : 1 }}><span className="icon-button" aria-hidden="true"><Icon name={section === "system" ? "shield" : "bell"} /></span><div><strong>{item.title}</strong>{item.body && <p style={{ color: "var(--muted)", marginTop: 4 }}>{item.body}</p>}<TimeDisplay iso={item.createdAt} /></div></article>)}
        </section>
      </div>
    </div>
  );
}
