"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { CreatorProfileResponse } from "@/lib/types/api";
import CreatorProfileContent from "@/components/public/CreatorProfileContent";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function MyProfileViewPage() {
  const [profile, setProfile] = useState<CreatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get<CreatorProfileResponse>("/api/creator/profile")
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="studio-page"><LoadingSpinner /></div>;
  if (!profile) return null;

  return <CreatorProfileContent creatorId={profile.id} showFollow={false} />;
}

