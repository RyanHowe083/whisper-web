"use client";

import { useCallback, useEffect, useState } from "react";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";
import SignalClusterCard from "@/components/creator/signal-inbox/SignalClusterCard";
import SignalInboxFilters from "@/components/creator/signal-inbox/SignalInboxFilters";
import SignalInboxSkeleton from "@/components/creator/signal-inbox/SignalInboxSkeleton";
import ClusterPublicAnswerDialog from "@/components/creator/signal-inbox/ClusterPublicAnswerDialog";
import { apiClient, ApiError } from "@/lib/api/client";
import { DEFAULT_SIGNAL_FILTERS, mergeSignalClusters, signalInboxQuery, type SignalInboxFilters as FilterValues } from "@/lib/signal-inbox";
import type { PostResponse, PublicAnswerResponse, SignalClusterResponse, SignalClusterStatus, SignalInboxPageResponse } from "@/lib/types/api";

export default function SignalInboxPage() {
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_SIGNAL_FILTERS);
  const [clusters, setClusters] = useState<SignalClusterResponse[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [postsError, setPostsError] = useState("");
  const [answerCluster, setAnswerCluster] = useState<SignalClusterResponse | null>(null);

  const loadPosts = useCallback(async () => {
    setPostsError("");
    try {
      setPosts(await apiClient.get<PostResponse[]>("/api/creator/posts"));
    } catch (caught) {
      setPostsError(caught instanceof ApiError ? caught.message : "Posts could not be loaded");
    }
  }, []);

  const load = useCallback(async (cursor?: string | null) => {
    if (cursor) setLoadingMore(true); else setLoading(true);
    setError("");
    try {
      const page = await apiClient.get<SignalInboxPageResponse>(`/api/creator/signal-inbox?${signalInboxQuery(filters, cursor)}`);
      setClusters((current) => cursor ? mergeSignalClusters(current, page.clusters) : page.clusters);
      setNextCursor(page.nextCursor);
      if (!cursor) setSelectedIds(new Set());
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : "Reply themes could not be loaded";
      if (cursor) setActionError(message); else setError(message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadPosts(); }, [loadPosts]);

  const updateStatus = async (clusterId: string, status: SignalClusterStatus) => {
    setActionError("");
    setBusyIds((current) => new Set(current).add(clusterId));
    try {
      const updated = await apiClient.patch<SignalClusterResponse>(`/api/creator/signal-inbox/clusters/${encodeURIComponent(clusterId)}/status`, { status });
      setClusters((current) => current.map((cluster) => cluster.id === updated.id ? updated : cluster));
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The cluster could not be updated");
    } finally {
      setBusyIds((current) => { const next = new Set(current); next.delete(clusterId); return next; });
    }
  };

  const bulkUpdate = async (status: "REVIEWED" | "ARCHIVED") => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    setActionError("");
    setBusyIds(new Set(ids));
    try {
      const updated = await apiClient.patch<SignalClusterResponse[]>("/api/creator/signal-inbox/clusters/status", { clusterIds: ids, status });
      setClusters((current) => mergeSignalClusters(current, updated));
      setSelectedIds(new Set());
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "Selected clusters could not be updated");
    } finally {
      setBusyIds(new Set());
    }
  };

  const publicAnswerPublished = (answer: PublicAnswerResponse) => {
    if (!answerCluster) return;
    setClusters((current) => current.map((cluster) => cluster.id === answerCluster.id ? { ...cluster, status: "ANSWERED", publicAnswerId: answer.id, publicAnswerEligibleReplyCount: 0, publicAnswerBlockReason: "This cluster already has a Public Answer" } : cluster));
  };

  return (
    <main className="studio-page signal-inbox-page">
      <header className="signal-page-header"><div><span className="eyebrow">Creator tool</span><h1 className="page-title">Reply themes</h1><p>See recurring ideas across your Replies and turn a strong theme into a Public Answer. Nothing is published automatically.</p></div><div className="signal-page-total"><strong>{clusters.reduce((sum, cluster) => sum + cluster.replyCount, 0)}</strong><span>Replies in view</span></div></header>
      <SignalInboxFilters key={JSON.stringify(filters)} value={filters} posts={posts} postsError={postsError} onApply={setFilters} onRetryPosts={loadPosts} />
      {selectedIds.size > 0 && <div className="signal-bulk-bar"><span>{selectedIds.size} selected</span><button type="button" className="btn btn-secondary btn-sm" onClick={() => bulkUpdate("REVIEWED")}>Mark reviewed</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => bulkUpdate("ARCHIVED")}>Archive</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedIds(new Set())}>Clear</button></div>}
      {actionError && <div className="signal-action-error"><ErrorBanner message={actionError} /></div>}
      {loading ? <SignalInboxSkeleton /> : error ? <ErrorBanner message={error} onRetry={() => load()} /> : clusters.length === 0 ? <EmptyState message="No clusters match these filters." sub="New Replies will appear here after they are persisted and classified." /> : (
        <div className="signal-cluster-list">
          {clusters.map((cluster) => <SignalClusterCard key={cluster.id} cluster={cluster} selected={selectedIds.has(cluster.id)} busy={busyIds.has(cluster.id)} onSelected={(selected) => setSelectedIds((current) => { const next = new Set(current); if (selected) next.add(cluster.id); else next.delete(cluster.id); return next; })} onStatus={(status) => updateStatus(cluster.id, status)} onCreatePublicAnswer={() => setAnswerCluster(cluster)} />)}
          {nextCursor ? <button type="button" className="btn btn-secondary signal-load-more" disabled={loadingMore} onClick={() => load(nextCursor)}>{loadingMore ? "Loading Replies..." : "Load more"}</button> : <div className="signal-caught-up"><strong>Caught up for these filters</strong><span>There are no more persisted clusters in this view.</span></div>}
        </div>
      )}
      {answerCluster && <ClusterPublicAnswerDialog cluster={answerCluster} onClose={() => setAnswerCluster(null)} onPublished={publicAnswerPublished} />}
    </main>
  );
}
