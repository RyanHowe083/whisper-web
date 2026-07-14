"use client";

import { usePathname } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import CreatorToolsNav from "@/components/creator/CreatorToolsNav";

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOwnerProfile = pathname === "/creator/view" || pathname === "/creator/live" || pathname === "/creator/profile";

  if (isOwnerProfile) {
    return <>{children}</>;
  }

  return <><AppHeader /><div className="creator-tools-shell"><header className="creator-tools-header"><div><span>Creator tools</span><h1>Create, reply, and publish</h1><p>Everything you need to shape your profile and conversations.</p></div><CreatorToolsNav /></header><div className="creator-tools-content">{children}</div></div></>;
}
