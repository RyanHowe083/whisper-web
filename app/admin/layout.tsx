"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import LoadingSpinner from "@/components/LoadingSpinner";
import { apiClient, ApiError } from "@/lib/api/client";
import type { AdminSessionResponse } from "@/lib/types/api";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AdminSessionResponse | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    apiClient.get<AdminSessionResponse>("/api/admin/session")
      .then(setSession)
      .catch((caught) => {
        if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) setDenied(true);
        else setDenied(true);
      });
  }, []);

  return <><AppHeader />{!session && !denied ? <main className="admin-access-state"><LoadingSpinner /></main> : denied ? <main className="admin-access-state"><ShieldCheck /><h1>Admin access required</h1><p>This area is checked by Whisper&apos;s server and is available only to authorized moderators.</p><Link className="btn btn-primary" href="/">Return home</Link></main> : <div className="admin-shell"><aside><div className="admin-identity"><ShieldCheck /><span><strong>Trust &amp; Safety</strong><small>{session?.role.toLowerCase()}</small></span></div><nav><Link href="/admin">Overview</Link><Link href="/admin/moderation">Moderation queue</Link></nav></aside><main>{children}</main></div>}</>;
}
