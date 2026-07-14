"use client";

import { ArrowRight, Clapperboard, Film, ListChecks, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { ClipResponse, ClipperAssignmentResponse, LiveSessionResponse } from "@/lib/types/api";

export default function HostDashboardPage() {
  const [assignmentCount, setAssignmentCount] = useState<number | null>(null);
  const [clipCount, setClipCount] = useState<number | null>(null);
  const [sessions, setSessions] = useState<LiveSessionResponse[]>([]);
  useEffect(() => {
    apiClient.get<ClipResponse[]>("/api/host/clips").then((data) => setClipCount(data.length)).catch(() => setClipCount(0));
    apiClient.get<ClipperAssignmentResponse[]>("/api/host/clips/assignments").then((data) => setAssignmentCount(data.filter((item) => item.active).length)).catch(() => setAssignmentCount(0));
    apiClient.get<LiveSessionResponse[]>("/api/creator/live").then(setSessions).catch(() => setSessions([]));
  }, []);
  const cards = [
    { label: "My Clips", detail: "Drafts and published moments", count: clipCount, href: "/host/clips", icon: Clapperboard },
    { label: "Assignments", detail: "Creators you can clip for", count: assignmentCount, href: "/host/assignments", icon: ListChecks },
    { label: "Stream history", detail: "Recordings and saved posts", count: sessions.length, href: "/host/streams", icon: Film },
  ];
  const savedPosts = sessions.filter((session) => session.savedPostId).length;
  return <main className="host-page"><section className="host-hero panel"><div><span>Current workspace</span><h2>Turn the strongest live moments into something people can revisit.</h2><p>Review assignments, shape clips, and keep playable stream recordings connected to their saved posts.</p></div><Radio /></section><div className="host-metric-grid">{cards.map((card) => { const Icon = card.icon; return <Link key={card.href} href={card.href} className="host-metric-card panel"><Icon /><span><strong>{card.count === null ? "—" : card.count}</strong><small>{card.label}</small><em>{card.detail}</em></span><ArrowRight /></Link>; })}</div>{savedPosts > 0 ? <section className="host-saved-strip panel"><Film /><div><strong>{savedPosts} saved {savedPosts === 1 ? "post" : "posts"} from streams</strong><span>Every saved post remains attached to its playable replay.</span></div><Link className="btn btn-secondary btn-sm" href="/host/streams">View library</Link></section> : <section className="host-onboarding panel"><Clapperboard /><div><h3>Your studio is ready</h3><p>Approved assignments and saved live recordings will appear here as they become available.</p></div></section>}</main>;
}
