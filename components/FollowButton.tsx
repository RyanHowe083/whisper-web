"use client";

import { useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import SignInPrompt from "@/components/auth/SignInPrompt";

interface FollowButtonProps {
  creatorId: string;
  initialFollowing?: boolean | null;
  compact?: boolean;
  onFollowChange?: (creatorId: string, following: boolean) => void;
}

export default function FollowButton({ creatorId, initialFollowing, compact, onFollowChange }: FollowButtonProps) {
  const [following, setFollowing] = useState<boolean>(initialFollowing === true);
  const [loading, setLoading] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!getAuthState().userId && !(process.env.NODE_ENV === "development" && getDevIdentity().userId)) {
      setSignInOpen(true);
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      if (following) {
        await apiClient.delete<void>(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`);
        setFollowing(false);
        onFollowChange?.(creatorId, false);
      } else {
        await apiClient.post<unknown>(`/api/fan/creators/${encodeURIComponent(creatorId)}/follow`);
        setFollowing(true);
        onFollowChange?.(creatorId, true);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.href = "/login";
      }
    } finally {
      setLoading(false);
    }
  };

  if (compact) {
    return <>
      <button
        onClick={handleToggle}
        disabled={loading}
        style={{
          fontSize: 12,
          fontWeight: 600,
          padding: "4px 12px",
          borderRadius: "var(--radius-pill)",
          border: following ? "1.5px solid var(--border)" : "1.5px solid var(--purple)",
          background: following ? "transparent" : "var(--purple)",
          color: following ? "var(--muted)" : "#fff",
          cursor: loading ? "not-allowed" : "pointer",
          transition: "all var(--fast)",
          whiteSpace: "nowrap" as const,
        }}
      >
        {loading ? "…" : following ? "Following" : "Follow"}
      </button>
      {signInOpen && <SignInPrompt action="follow this profile" close={() => setSignInOpen(false)} />}
    </>;
  }

  return <>
    <button
      onClick={handleToggle}
      disabled={loading}
      className={following ? "btn btn-ghost btn-sm" : "btn btn-secondary btn-sm"}
      style={{ whiteSpace: "nowrap" as const }}
    >
      {loading ? "…" : following ? "✓ Following" : "+ Follow"}
    </button>
    {signInOpen && <SignInPrompt action="follow this profile" close={() => setSignInOpen(false)} />}
  </>;
}
