"use client";

import { useParams } from "next/navigation";
import CreatorProfileContent from "@/components/public/CreatorProfileContent";

export default function CreatorProfilePage() {
  const { creatorId } = useParams<{ creatorId: string }>();
  return <CreatorProfileContent creatorId={creatorId} showFollow={true} />;
}
