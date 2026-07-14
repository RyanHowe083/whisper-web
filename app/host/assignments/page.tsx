"use client";

import { ArrowUpRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import AvatarDisplay from "@/components/AvatarDisplay";
import LoadingSpinner from "@/components/LoadingSpinner";
import { apiClient } from "@/lib/api/client";
import type { ClipperAssignmentResponse } from "@/lib/types/api";

export default function HostAssignmentsPage() {
  const [assignments, setAssignments] = useState<ClipperAssignmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { apiClient.get<ClipperAssignmentResponse[]>("/api/host/clips/assignments").then(setAssignments).catch(() => setError("Assignments could not be loaded.")).finally(() => setLoading(false)); }, []);
  if (loading) return <main className="host-page"><LoadingSpinner /></main>;
  return <main className="host-page"><header className="host-page-title"><div><span>Workspace</span><h2>Assignments</h2><p>Creators who have approved you to shape clips from their media.</p></div></header>{error && <div className="studio-error" role="alert">{error}</div>}{assignments.length === 0 ? <section className="empty-state panel"><ListChecks /><h2>No assignments yet</h2><p>Creator approvals will appear here when they are available.</p></section> : <div className="assignment-grid">{assignments.map((assignment) => <article className="assignment-card panel" key={assignment.creatorId}><AvatarDisplay avatarUrl={assignment.creatorAvatarUrl} name={assignment.creatorDisplayName ?? "Creator"} size={52} borderRadius="50%" /><div><span>{assignment.active ? "Active assignment" : "Inactive"}</span><h3>{assignment.creatorDisplayName ?? "Creator"}</h3><p>{assignment.role.toLowerCase().replaceAll("_", " ")}</p></div><Link href={`/c/${assignment.creatorId}`} aria-label={`View ${assignment.creatorDisplayName ?? "creator"} profile`}><ArrowUpRight /></Link></article>)}</div>}</main>;
}
