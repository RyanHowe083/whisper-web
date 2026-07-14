"use client";

import { Clapperboard, FileText, Lightbulb, Radio, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/creator/posts", label: "Posts", icon: FileText },
  { href: "/creator/inbox", label: "Reply themes", icon: Lightbulb },
  { href: "/creator/stitched", label: "Public Answers", icon: Lightbulb },
  { href: "/creator/clips", label: "Clips", icon: Clapperboard },
  { href: "/creator/live", label: "Live", icon: Radio },
  { href: "/creator/profile", label: "Settings", icon: Settings },
];

export default function CreatorToolsNav() {
  const pathname = usePathname();
  return <nav className="host-nav creator-tools-nav" aria-label="Creator tools">{items.map((item) => { const Icon = item.icon; const active = pathname === item.href || pathname.startsWith(`${item.href}/`); return <Link key={item.href} href={item.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}><Icon />{item.label}</Link>; })}</nav>;
}
