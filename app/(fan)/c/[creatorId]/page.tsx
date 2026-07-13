"use client";

import { useParams } from "next/navigation";
import CreatorProfileContent from "@/components/public/CreatorProfileContent";
import AppHeader from "@/components/AppHeader";

export default function CreatorProfilePage() {
  const { creatorId } = useParams<{ creatorId: string }>();
  return <><AppHeader /><main className="with-global-nav"><CreatorProfileContent creatorId={creatorId} showFollow={true} /></main></>;
}
