"use client";

import { Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { TopEightResponse } from "@/lib/types/api";

export default function PublicTopEight({ creatorId, isOwner }: { creatorId: string; isOwner: boolean | null }) {
  const [data, setData] = useState<TopEightResponse | null>(null);
  useEffect(() => { let active = true; void apiClient.get<TopEightResponse>(`/api/v1/profiles/${creatorId}/top-eight`).then((value) => { if (active) setData(value); }).catch(() => setData({ version: 0, members: [] })); return () => { active = false; }; }, [creatorId]);
  if (!data || !data.members.length && !isOwner) return null;
  return <section className="top-eight-panel panel public-top-eight"><div className="section-title"><div><Sparkles /><h2>Top 8</h2></div>{isOwner && <button type="button" onClick={() => window.location.assign("/?view=profile")}>{data.members.length ? "Edit Top 8" : "Add people"}</button>}</div>{data.members.length ? <div className="top-eight-grid">{data.members.map((member) => <button className="top-eight-card" type="button" key={member.user.id} onClick={() => window.location.assign(`/c/${member.user.id}`)}><span className="avatar avatar-0 avatar-lg" role="img" aria-label={`${member.user.displayName} avatar`} /><strong>{member.user.displayName}{member.user.verified && <Check />}</strong><small>@{member.user.username}</small>{member.user.followedByViewer && <span>Following</span>}</button>)}</div> : <div className="top-eight-empty">Choose the people you want to feature.</div>}</section>;
}
