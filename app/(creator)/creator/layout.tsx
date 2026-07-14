"use client";

import { usePathname } from "next/navigation";
import StudioSidebar from "@/components/creator/StudioSidebar";

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOwnerProfile = pathname === "/creator/view" || pathname === "/creator/live" || pathname === "/creator/profile";

  if (isOwnerProfile) {
    return <>{children}</>;
  }

  return (
    <div className="studio-layout">
      <StudioSidebar />
      <div className="studio-content">
        {children}
      </div>
    </div>
  );
}
