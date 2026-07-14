"use client";

import { ArrowRight, Clapperboard, Film, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";
import type { ClipResponse, LiveSessionResponse } from "@/lib/types/api";

export default function HostDashboardPage() {
  const [clipCount, setClipCount] = useState<number | null>(null);
  const [sessions, setSessions] = useState<LiveSessionResponse[]>([]);
  useEffect(() => {
    apiClient.get<ClipResponse[]>("/api/host/clips").then((data) => setClipCount(data.length)).catch(() => setClipCount(0));
    apiClient.get<LiveSessionResponse[]>("/api/creator/live").then(setSessions).catch(() => setSessions([]));
  }, []);
  const cards = [
    { label: "My Clips", detail: "Playable moments from your replays", count: clipCount, href: "/host/clips", icon: Clapperboard },
    { label: "Stream history", detail: "Recordings and saved posts", count: sessions.length, href: "/host/streams", icon: Film },
  ];
  const savedPosts = sessions.filter((session) => session.savedPostId).length;
  return <main className="host-page"><section className="host-hero panel"><div><span>Creator studio</span><h2>Turn your best live moments into clips people want to replay.</h2><p>Your finished streams, playable recordings, clips, and saved posts stay connected here.</p></div><Radio /></section><div className="host-metric-grid">{cards.map((card) => { const Icon = card.icon; return <Link key={card.href} href={card.href} className="host-metric-card panel"><Icon /><span><strong>{card.count === null ? "—" : card.count}</strong><small>{card.label}</small><em>{card.detail}</em></span><ArrowRight /></Link>; })}</div>{savedPosts > 0 ? <section className="host-saved-strip panel"><Film /><div><strong>{savedPosts} saved {savedPosts === 1 ? "post" : "posts"} from streams</strong><span>Every saved post remains attached to its playable replay.</span></div><Link className="btn btn-secondary btn-sm" href="/host/streams">View library</Link></section> : <section className="host-onboarding panel"><Clapperboard /><div><h3>Ready when you go live</h3><p>Finish a recorded stream, then return here to replay it, save it as a post, or create a clip.</p></div><Link className="btn btn-primary btn-sm" href="/creator/live">Go Live</Link></section>}</main>;
}
