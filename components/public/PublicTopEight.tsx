"use client";

import { LockKeyhole, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import AvatarDisplay from "@/components/AvatarDisplay";
import TopEightManagerDialog from "@/components/profile/TopEightManagerDialog";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CreatorTopEightResponse, PublicCreatorTopEightMemberResponse } from "@/lib/types/api";

export default function PublicTopEight({ creatorId, isOwner }: { creatorId: string; isOwner: boolean | null }) {
  const [result, setResult] = useState<{ key: string; privateData: CreatorTopEightResponse | null; publicData: PublicCreatorTopEightMemberResponse[] | null; error: string }>({ key: "", privateData: null, publicData: null, error: "" });
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(false);
  const requestKey = isOwner === null ? "pending" : `${creatorId}:${isOwner ? "owner" : "public"}:${reload}`;

  useEffect(() => {
    if (isOwner === null) return;
    let active = true;
    const request = isOwner
      ? apiClient.get<CreatorTopEightResponse>("/api/creator/top-eight")
      : apiClient.get<PublicCreatorTopEightMemberResponse[]>(`/api/creators/${encodeURIComponent(creatorId)}/top-eight`);
    void request.then((value) => {
      if (!active) return;
      if (isOwner) setResult({ key: requestKey, privateData: value as CreatorTopEightResponse, publicData: null, error: "" });
      else setResult({ key: requestKey, privateData: null, publicData: value as PublicCreatorTopEightMemberResponse[], error: "" });
    }).catch((reason) => {
      if (active) setResult({ key: requestKey, privateData: null, publicData: null, error: reason instanceof ApiError ? reason.message : "Top 8 could not be loaded" });
    });
    return () => { active = false; };
  }, [creatorId, isOwner, reload, requestKey]);

  const current = result.key === requestKey ? result : { privateData: null, publicData: null, error: "" };
  const privateData = current.privateData;
  const publicData = current.publicData;
  const error = current.error;
  if (isOwner === false && publicData?.length === 0 && !error) return null;
  const loading = !error && (isOwner === null || (isOwner ? !privateData : !publicData));
  const members = isOwner ? privateData?.members ?? [] : publicData ?? [];

  return <>
    <section className="top-eight-panel panel public-top-eight" aria-busy={loading}>
      <div className="section-title">
        <div><Sparkles /><h2>Top 8</h2>{isOwner && <span className="top-eight-private-label"><LockKeyhole /> Private by default</span>}</div>
        {isOwner && privateData && <button type="button" onClick={() => setEditing(true)}>{members.length ? "Manage Top 8" : "Add people"}</button>}
      </div>
      {loading ? <div className="top-eight-loading" role="status">{Array.from({ length: 4 }, (_, index) => <span key={index} />)}<em>Loading Top 8…</em></div>
        : error ? <div className="top-eight-error" role="alert"><p>{error}</p><button className="secondary-cta" type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></div>
          : members.length ? <div className="top-eight-grid">{members.map((member) => {
            const href = "creatorProfileId" in member && member.creatorProfileId ? `/c/${member.creatorProfileId}` : `/u/${member.userId}`;
            return <Link className="top-eight-card" href={href} key={member.userId}>
              <span className="top-eight-position">{member.position}</span>
              <AvatarDisplay name={member.displayName} avatarUrl={member.avatarUrl} size={58} borderRadius="50%" />
              <strong>{member.displayName}</strong>
              {isOwner && "publicOptIn" in member && <small>{member.publicOptIn && privateData?.publicEnabled ? "Visible publicly" : "Private selection"}</small>}
            </Link>;
          })}</div>
            : <div className="top-eight-empty"><p>Choose up to eight supporters. Signal Score can suggest people, but you control every position.</p>{isOwner && <button className="secondary-cta" type="button" onClick={() => setEditing(true)}>Add people</button>}</div>}
    </section>
    {editing && privateData && <TopEightManagerDialog initial={privateData} close={() => setEditing(false)} saved={(value) => { setResult({ key: requestKey, privateData: value, publicData: null, error: "" }); setEditing(false); }} />}
  </>;
}
