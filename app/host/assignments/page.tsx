import { ListChecks } from "lucide-react";
import Link from "next/link";

export default function HostAssignmentsPage() {
  return <main className="host-page"><section className="empty-state panel"><ListChecks /><h2>Team clipping is coming later</h2><p>Assignment workflows are hidden while we focus on a reliable creator-owned recording and clip experience.</p><Link className="btn btn-primary" href="/host/streams">Open your recordings</Link></section></main>;
}
