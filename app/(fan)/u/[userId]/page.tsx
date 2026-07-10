"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiClient, ApiError } from "@/lib/api/client";
import AvatarDisplay from "@/components/AvatarDisplay";
import LoadingSpinner from "@/components/LoadingSpinner";

interface FanPublicProfile {
  displayName: string;
  avatarUrl: string | null;
}

export default function FanProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<FanPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    apiClient.get<FanPublicProfile>(`/api/users/${encodeURIComponent(userId)}/public-profile`)
      .then(setProfile)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
          setNotFound(true);
        }
      })
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <div className="page-wrap"><LoadingSpinner /></div>;

  if (notFound || !profile) {
    return (
      <div className="page-wrap" style={{ maxWidth: 480, textAlign: "center", paddingTop: 80 }}>
        <div style={{ fontSize: 48, marginBottom: 20 }}>👤</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--ink)", marginBottom: 12 }}>Profile not found</h1>
        <p style={{ fontSize: 15, color: "var(--muted)", marginBottom: 28, lineHeight: 1.65 }}>
          This supporter&apos;s profile is private or doesn&apos;t exist.
        </p>
        <Link href="/" className="btn btn-secondary btn-sm">Go home</Link>
      </div>
    );
  }

  return (
    <div className="page-wrap" style={{ maxWidth: 480 }}>
      <div className="card" style={{ padding: "48px 32px", textAlign: "center" as const }}>
        <AvatarDisplay name={profile.displayName} avatarUrl={profile.avatarUrl} size={88} borderRadius="50%" />
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "var(--ink)", margin: "20px 0 8px", letterSpacing: "-.03em" }}>
          {profile.displayName}
        </h1>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 16px", background: "var(--soft-lavender)", borderRadius: "var(--radius-pill)", fontSize: 13, fontWeight: 700, color: "var(--purple)" }}>
          ⭐ Top Supporter
        </div>
        <div className="privacy-notice" style={{ marginTop: 28 }}>
          🔒 Fan activity and whispers are private to each creator.
        </div>
        <Link href="/search" className="btn btn-primary btn-sm" style={{ marginTop: 20 }}>
          Find Creators
        </Link>
      </div>
    </div>
  );
}

