"use client";

import { useParams } from "next/navigation";
import BroadcasterStudio from "@/components/live/BroadcasterStudio";

export default function BroadcasterStudioPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <BroadcasterStudio sessionId={sessionId} />;
}
