import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

export default function AdminPage() {
  return <div className="admin-overview"><span className="eyebrow"><ShieldCheck /> Trust &amp; Safety</span><h1>Keep Whisper safe</h1><p>Review user reports, automated flags, and prior enforcement from one launch-ready queue.</p><Link href="/admin/moderation" className="admin-overview-card"><ShieldCheck /><span><strong>Moderation queue</strong><small>Review reports and take audited action</small></span><ArrowRight /></Link></div>;
}
