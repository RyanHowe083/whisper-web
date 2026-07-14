"use client";

import Link from "next/link";
import { Shield, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import LoadingSpinner from "@/components/LoadingSpinner";
import { apiClient, ApiError } from "@/lib/api/client";
import type { PublicAnswerResponse } from "@/lib/types/api";

export default function PublicAnswerPage({ answerId }: { answerId: string }) {
  const [answer, setAnswer] = useState<PublicAnswerResponse | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; void apiClient.get<PublicAnswerResponse>(`/api/v1/public-answers/${answerId}`).then((value) => { if (active) setAnswer(value); }).catch((reason) => { if (active) setError(reason instanceof ApiError ? reason.message : "Public Answer could not be loaded"); }); return () => { active = false; }; }, [answerId]);
  return <><AppHeader /><main className="page-wrap public-answer-page">{!answer && !error && <LoadingSpinner />}{error && <section className="card"><h1>Public Answer unavailable</h1><p>{error}</p><Link className="btn btn-secondary" href="/">Return home</Link></section>}{answer && <article className="card public-answer-detail"><span className="eyebrow"><Sparkles /> Public Answer</span><blockquote>{answer.quotedText}</blockquote><p>{answer.response}</p><div><Shield />The private sender&apos;s identity is not part of this public response.</div><Link className="btn btn-secondary" href={`/c/${answer.creatorId}`}>View creator profile</Link></article>}</main></>;
}
