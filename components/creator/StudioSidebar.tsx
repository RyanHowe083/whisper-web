"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import type { CreatorProfileResponse } from "@/lib/types/api";
import AvatarDisplay from "@/components/AvatarDisplay";
import { isCreator } from "@/lib/identity/auth";

const NAV_ITEMS = [
  { href: "/creator/view", icon: "👤", label: "My Profile" },
  { href: "/creator/inbox", icon: "📬", label: "Inbox" },
  { href: "/creator/posts", icon: "📝", label: "Posts" },
  { href: "/creator/stitched", icon: "✂️", label: "Stitched" },
  { href: "/creator/fans", icon: "⭐", label: "Top Fans" },
  { href: "/creator/circles", icon: "⭕", label: "Circles" },
  { href: "/creator/live", icon: "🎙️", label: "Live" },
  { href: "/creator/clips", icon: "🎬", label: "Clips" },
  { href: "/creator/profile", icon: "⚙️", label: "Settings" },
];

export default function StudioSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient.get<CreatorProfileResponse>("/api/creator/profile")
      .then(setProfile)
      .catch(() => {
        if (!isCreator()) {
          router.replace("/onboarding");
        } else {
          setFailed(true);
        }
      });
  }, [router]);

  return (
    <aside className="studio-sidebar">
      <div style={{ padding: "24px 16px 16px" }}>
        {profile ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <AvatarDisplay
              name={profile.displayName}
              avatarUrl={profile.avatarUrl}
              size={36}
              borderRadius="var(--radius-sm)"
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", letterSpacing: "-.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{profile.displayName}</div>
              <div style={{ fontSize: 11, color: profile.whispersEnabled ? "var(--success)" : "var(--faint)", fontWeight: 600 }}>
                {profile.whispersEnabled ? "● Accepting replies" : "● Replies off"}
              </div>
            </div>
          </div>
        ) : failed ? (
          <div style={{ padding: "10px 12px", background: "var(--canvas)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", marginBottom: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--danger)", marginBottom: 4 }}>Could not load profile</div>
            <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.5 }}>Check your connection and try refreshing.</div>
          </div>
        ) : (
          <div style={{ height: 36, background: "var(--canvas)", borderRadius: "var(--radius-sm)", marginBottom: 8 }} />
        )}
      </div>

      <div style={{ height: 1, background: "var(--border)", margin: "0 16px" }} />

      <nav style={{ padding: "12px 0", flex: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href} className={`sidebar-link${active ? " active" : ""}`}>
              <span className="sidebar-icon">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ height: 1, background: "var(--border)", margin: "0 16px" }} />

      <div style={{ padding: "12px 8px 16px" }}>
        {profile && (
          <Link href={`/c/${encodeURIComponent(profile.id)}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", fontSize: 13, fontWeight: 500, color: "var(--muted)", textDecoration: "none", borderRadius: "var(--radius-sm)", transition: "all var(--fast)" }}>
            <span style={{ fontSize: 13 }}>↗</span>
            View public page
          </Link>
        )}
        <div style={{ margin: "8px 16px 0", padding: "10px 12px", background: "var(--private-gradient)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 11, color: "var(--slate)", lineHeight: 1.5 }}>
          🎭 Stitches never reveal fan identity
        </div>
      </div>
    </aside>
  );
}

