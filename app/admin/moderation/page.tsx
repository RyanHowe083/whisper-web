"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Filter, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ModerationFlagItem } from "@/lib/types/api";
import ErrorBanner from "@/components/ErrorBanner";
import ModerationReportCard from "@/components/admin/ModerationReportCard";
import ModerationActionDialog from "@/components/admin/ModerationActionDialog";

const targetTypes = ["POST", "REPLY", "PUBLIC_ANSWER", "CLIP", "LIVE_SESSION", "LIVE_QUESTION", "PROFILE", "DIRECT_MESSAGE", "MEDIA_ASSET"];
const reasons = ["SPAM", "HARASSMENT", "HATE", "SEXUAL_CONTENT", "VIOLENCE", "SELF_HARM", "ILLEGAL_ACTIVITY", "CHILD_SAFETY", "NON_CONSENSUAL_INTIMATE_CONTENT", "COPYRIGHT", "IMPERSONATION", "PRIVATE_INFORMATION", "OTHER"];

export default function AdminModerationPage() {
  const [reports, setReports] = useState<ModerationFlagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selected, setSelected] = useState<ModerationFlagItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({ status: "", reason: "", targetType: "", ageHours: "", minReporterCount: "", minAutomatedScore: "", search: "" });

  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value.trim()) params.set(key, value.trim()); });
    return params.toString();
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setReports(await apiClient.get<ModerationFlagItem[]>(`/api/admin/moderation${query ? `?${query}` : ""}`)); }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : "The moderation queue could not be loaded."); }
    finally { setLoading(false); }
  }, [query]);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 200); return () => window.clearTimeout(timer); }, [load]);

  const act = async (action: string, reason: string, notes: string) => {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      await apiClient.post(`/api/admin/moderation/${selected.id}/actions`, { action, reason, notes: notes || null });
      setSuccess(action === "NO_ACTION" ? "Report dismissed." : "Moderation action saved and audited.");
      setSelected(null);
      await load();
    } catch (caught) { setError(caught instanceof ApiError ? caught.message : "The moderation action could not be saved."); }
    finally { setSaving(false); }
  };

  const setFilter = (key: keyof typeof filters, value: string) => setFilters((current) => ({ ...current, [key]: value }));

  return <div className="admin-moderation-page"><header className="admin-page-header"><div><span className="eyebrow"><ShieldCheck /> Trust &amp; Safety</span><h1>Moderation queue</h1><p>Review reports by risk and take server-authoritative action.</p></div><button type="button" className="btn btn-secondary" onClick={() => void load()} disabled={loading}><RefreshCw /> Refresh</button></header>{error && <ErrorBanner message={error} onRetry={load} />}{success && <div className="moderation-success" role="status"><ShieldCheck />{success}<button type="button" onClick={() => setSuccess("")}>Dismiss</button></div>}<section className="moderation-filters" aria-label="Moderation filters"><div className="moderation-search"><Search /><input value={filters.search} onChange={(event) => setFilter("search", event.target.value)} placeholder="Search target or user ID" aria-label="Search target or user ID" /></div><label><span>Status</span><select value={filters.status} onChange={(event) => setFilter("status", event.target.value)}><option value="">Active queue</option><option value="OPEN">Open</option><option value="REVIEWING">Reviewing</option><option value="ESCALATED">Escalated</option><option value="RESOLVED">Resolved</option><option value="DISMISSED">Dismissed</option></select></label><label><span>Reason</span><select value={filters.reason} onChange={(event) => setFilter("reason", event.target.value)}><option value="">All reasons</option>{reasons.map((reason) => <option key={reason} value={reason}>{reason.replaceAll("_", " ").toLowerCase()}</option>)}</select></label><label><span>Target</span><select value={filters.targetType} onChange={(event) => setFilter("targetType", event.target.value)}><option value="">All content</option>{targetTypes.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ").toLowerCase()}</option>)}</select></label><label><span>Older than</span><select value={filters.ageHours} onChange={(event) => setFilter("ageHours", event.target.value)}><option value="">Any age</option><option value="1">1 hour</option><option value="24">24 hours</option><option value="72">3 days</option><option value="168">7 days</option></select></label><label><span>Reporters</span><input type="number" min="1" value={filters.minReporterCount} onChange={(event) => setFilter("minReporterCount", event.target.value)} placeholder="Minimum" /></label><label><span>Auto score</span><input type="number" min="0" max="1" step="0.05" value={filters.minAutomatedScore} onChange={(event) => setFilter("minAutomatedScore", event.target.value)} placeholder="0.00–1.00" /></label><button type="button" className="btn btn-ghost" onClick={() => setFilters({ status: "", reason: "", targetType: "", ageHours: "", minReporterCount: "", minAutomatedScore: "", search: "" })}><Filter /> Clear filters</button></section>{loading ? <div className="moderation-loading" role="status"><span />Loading reports…</div> : reports.length === 0 ? <section className="moderation-empty"><ShieldCheck /><h2>Queue is clear</h2><p>No reports match these filters.</p></section> : <section className="moderation-report-list" aria-live="polite">{reports.map((report) => <ModerationReportCard key={report.id} report={report} onAction={setSelected} />)}</section>}{selected && <ModerationActionDialog report={selected} onClose={() => setSelected(null)} onSubmit={act} saving={saving} />}</div>;
}
