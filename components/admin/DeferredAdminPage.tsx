import { Construction } from "lucide-react";
import Link from "next/link";

export default function DeferredAdminPage({ title }: { title: string }) {
  return <section className="empty-state panel"><Construction /><h1>{title} is not available yet</h1><p>This advanced administration surface is hidden until its server contracts and audit behavior are complete.</p><Link className="btn btn-secondary" href="/admin/moderation">Open moderation</Link></section>;
}
