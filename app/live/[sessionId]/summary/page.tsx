"use client";

import { useParams } from "next/navigation";
import PostStreamSummary from "@/components/live/PostStreamSummary";

export default function PostStreamSummaryPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <PostStreamSummary sessionId={sessionId} />;
}
