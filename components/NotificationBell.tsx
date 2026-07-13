"use client";

import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api/client";
import type { NotificationResponse, UnreadCountResponse } from "@/lib/types/api";
import Icon from "@/components/Icon";

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCount = useCallback(async () => {
    try {
      const data = await apiClient.get<UnreadCountResponse>("/api/fan/notifications/unread-count");
      setUnreadCount(data.unreadCount);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<NotificationResponse[]>("/api/fan/notifications");
      setNotifications(data);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const handleOpen = async () => {
    setOpen((v) => !v);
    if (!open) {
      await fetchNotifications();
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.post("/api/fan/notifications/read-all", {});
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={handleOpen}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        className="icon-button"
        style={{
          position: "relative", background: "none", border: "none", cursor: "pointer",
          padding: "6px 8px", borderRadius: "var(--radius-pill)", color: "var(--slate)",
          fontSize: 18, lineHeight: 1, display: "flex", alignItems: "center",
        }}
      >
        <Icon name="bell" />
        {unreadCount > 0 && (
          <span style={{
            position: "absolute", top: 2, right: 2,
            background: "var(--purple)", color: "#fff",
            borderRadius: "50%", width: 16, height: 16,
            fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 200 }}
            aria-hidden
          />
          <div role="dialog" aria-label="Notifications" style={{
            position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 201,
            width: 340, maxHeight: 480, overflowY: "auto",
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
              {unreadCount > 0 && (
                <button onClick={markAllRead} style={{ fontSize: 12, color: "var(--purple)", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}>
                  Mark all read
                </button>
              )}
            </div>

            {loading && (
              <div style={{ padding: 24, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Loading…</div>
            )}

            {!loading && notifications.length === 0 && (
              <div style={{ padding: 24, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>No notifications yet</div>
            )}

            {!loading && notifications.map((n) => (
              <div key={n.id} style={{
                padding: "12px 16px", borderBottom: "1px solid var(--border)",
                background: n.read ? "transparent" : "var(--soft-lavender)",
                display: "flex", flexDirection: "column", gap: 2,
              }}>
                <span style={{ fontSize: 13, fontWeight: n.read ? 400 : 600, color: "var(--ink)" }}>{n.title}</span>
                {n.body && <span style={{ fontSize: 12, color: "var(--muted)" }}>{n.body}</span>}
                <span style={{ fontSize: 11, color: "var(--faint)" }}>{new Date(n.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

