"use client";

import { Clapperboard, History, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/host", label: "Overview", icon: LayoutGrid },
  { href: "/host/clips", label: "My Clips", icon: Clapperboard },
  { href: "/host/streams", label: "Stream history", icon: History },
];

export default function HostNav() {
  const pathname = usePathname();
  return <nav className="host-nav" aria-label="Creator tools">{items.map((item) => { const Icon = item.icon; const active = item.href === "/host" ? pathname === item.href : pathname.startsWith(item.href); return <Link key={item.href} href={item.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}><Icon />{item.label}</Link>; })}</nav>;
}
