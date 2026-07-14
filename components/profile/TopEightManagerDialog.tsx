"use client";

import { ChevronDown, Lock, LockOpen, Plus, Search, ShieldAlert, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AvatarDisplay from "@/components/AvatarDisplay";
import { apiClient, ApiError } from "@/lib/api/client";
import { moveTopEightMember, placeTopEightMember, topEightSelectionChanged } from "@/lib/profile/top-eight";
import type { CreatorTopEightCandidatePageResponse, CreatorTopEightCandidateResponse, CreatorTopEightMemberResponse, CreatorTopEightResponse } from "@/lib/types/api";

interface Props {
  initial: CreatorTopEightResponse;
  close: () => void;
  saved: (value: CreatorTopEightResponse) => void;
}

export default function TopEightManagerDialog({ initial, close, saved }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(initial.members);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<CreatorTopEightCandidatePageResponse | null>(null);
  const [candidateError, setCandidateError] = useState("");
  const [reload, setReload] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [publicEnabled, setPublicEnabled] = useState(initial.publicEnabled);
  const [monthlySuggestions, setMonthlySuggestions] = useState(initial.monthlySuggestionsEnabled);
  const [automaticRotation, setAutomaticRotation] = useState(initial.automaticRotationEnabled);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [saveError, setSaveError] = useState("");
  const settingsChanged = publicEnabled !== initial.publicEnabled || monthlySuggestions !== initial.monthlySuggestionsEnabled || automaticRotation !== initial.automaticRotationEnabled;
  const selectionChanged = topEightSelectionChanged(initial.members, selected);
  const dirty = selectionChanged || settingsChanged;
  const available = useMemo(() => page?.items.filter((candidate) => !selected.some((member) => member.userId === candidate.userId)) ?? [], [page, selected]);
  const attemptClose = useCallback(() => { if (!dirty || window.confirm("Discard your unsaved Top 8 changes?")) close(); }, [close, dirty]);

  useEffect(() => {
    const prior = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") attemptClose();
      if (event.key !== "Tab" || !ref.current) return;
      const controls = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), [tabindex='0']"));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); document.body.style.overflow = overflow; prior?.focus(); };
  }, [attemptClose]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPage(null);
      setCandidateError("");
      void apiClient.get<CreatorTopEightCandidatePageResponse>(`/api/creator/top-eight/candidates?q=${encodeURIComponent(query)}&limit=30`, { signal: controller.signal })
        .then(setPage)
        .catch((reason) => { if (!controller.signal.aborted) setCandidateError(reason instanceof ApiError ? reason.message : "Supporter recommendations could not be loaded"); });
    }, 180);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query, reload]);

  const move = (index: number, offset: -1 | 1) => setSelected((items) => moveTopEightMember(items, index, offset));
  const add = (candidate: CreatorTopEightCandidateResponse) => setSelected((items) => [...items, candidateToMember(candidate, items.length + 1)]);
  const remove = (userId: string) => setSelected((items) => normalizePositions(items.filter((member) => member.userId !== userId)));
  const toggleLock = (userId: string) => setSelected((items) => items.map((member) => member.userId === userId ? { ...member, locked: !member.locked } : member));

  const loadMore = async () => {
    if (!page?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setCandidateError("");
    try {
      const next = await apiClient.get<CreatorTopEightCandidatePageResponse>(`/api/creator/top-eight/candidates?q=${encodeURIComponent(query)}&limit=30&cursor=${encodeURIComponent(page.nextCursor)}`);
      setPage((current) => current ? { items: dedupeCandidates([...current.items, ...next.items]), nextCursor: next.nextCursor } : next);
    } catch (reason) {
      setCandidateError(reason instanceof ApiError ? reason.message : "More recommendations could not be loaded");
    } finally { setLoadingMore(false); }
  };

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      let current = initial;
      if (selectionChanged) current = await apiClient.put<CreatorTopEightResponse>("/api/creator/top-eight", { version: initial.version, members: selected.map((member) => ({ userId: member.userId, locked: member.locked })) });
      if (settingsChanged) current = await apiClient.patch<CreatorTopEightResponse>("/api/creator/top-eight/settings", { publicEnabled, monthlySuggestionsEnabled: monthlySuggestions, automaticRotationEnabled: automaticRotation });
      saved(current);
    } catch (reason) {
      setSaveError(reason instanceof ApiError ? reason.message : "Top 8 could not be saved");
      try {
        const current = await apiClient.get<CreatorTopEightResponse>("/api/creator/top-eight");
        setSelected(current.members);
        setPublicEnabled(current.publicEnabled);
        setMonthlySuggestions(current.monthlySuggestionsEnabled);
        setAutomaticRotation(current.automaticRotationEnabled);
      } catch {
        setSaveError("Top 8 could not be saved or refreshed. Close and retry.");
      }
    } finally { setSaving(false); }
  };

  const rotate = async () => {
    if (saving || rotating || !window.confirm("Replace unlocked positions with the current recommendations?")) return;
    setRotating(true);
    setSaveError("");
    try {
      saved(await apiClient.post<CreatorTopEightResponse>("/api/creator/top-eight/rotate"));
    } catch (reason) {
      setSaveError(reason instanceof ApiError ? reason.message : "Top 8 could not be rotated");
    } finally { setRotating(false); }
  };

  return <div className="modal-backdrop profile-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) attemptClose(); }}>
    <section ref={ref} tabIndex={-1} className="modal profile-dialog top-eight-manager" role="dialog" aria-modal="true" aria-labelledby="top-eight-manager-title">
      <div className="modal-head"><div><h2 id="top-eight-manager-title">Manage Top 8</h2><p>You choose every member and position.</p></div><button className="icon-button" type="button" onClick={attemptClose} aria-label="Close Top 8 manager"><X /></button></div>
      <div className="top-eight-manager-body">
        <section aria-labelledby="selected-top-eight-title"><div className="top-eight-manager-heading"><h3 id="selected-top-eight-title">Selected supporters</h3><span>{selected.length}/8</span></div>
          {selected.length ? <div className="top-eight-selected">{selected.map((person, index) => <div className="top-eight-edit-row" key={person.userId} draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { const from = Number(event.dataTransfer.getData("text/plain")); setSelected((items) => normalizePositions(placeTopEightMember(items, from, index))); }}>
            <span>{index + 1}</span><AvatarDisplay name={person.displayName} avatarUrl={person.avatarUrl} size={36} borderRadius="50%" /><div><strong>{person.displayName}</strong><small>{person.publicOptIn ? "Public opt-in granted" : "Private only"}</small></div>
            <button className="icon-button move-up" type="button" aria-label={`Move ${person.displayName} up`} disabled={index === 0} onClick={() => move(index, -1)}><ChevronDown /></button>
            <button className="icon-button" type="button" aria-label={`Move ${person.displayName} down`} disabled={index === selected.length - 1} onClick={() => move(index, 1)}><ChevronDown /></button>
            <button className="icon-button" type="button" aria-label={`${person.locked ? "Unlock" : "Lock"} ${person.displayName}`} aria-pressed={person.locked} onClick={() => toggleLock(person.userId)}>{person.locked ? <Lock /> : <LockOpen />}</button>
            <button className="icon-button" type="button" aria-label={`Remove ${person.displayName}`} onClick={() => remove(person.userId)}><X /></button>
          </div>)}</div> : <p className="top-eight-selection-empty">No one is selected. Add supporters from the real recommendations below.</p>}
        </section>

        <section aria-labelledby="top-eight-candidates-title"><div className="top-eight-manager-heading"><div><h3 id="top-eight-candidates-title">Add people</h3><p>Followers, active supporters, and recent meaningful contributors.</p></div></div>
          <label className="people-dialog-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search supporters" aria-label="Search Top 8 supporters" /></label>
          <div className="top-eight-candidates" aria-live="polite">{candidateError ? <div className="top-eight-candidate-state" role="alert"><ShieldAlert /><p>{candidateError}</p><button className="secondary-cta" type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></div>
            : !page ? Array.from({ length: 4 }, (_, index) => <div className="people-skeleton" key={index} />)
              : available.length ? <>{available.map((candidate) => <button type="button" key={candidate.userId} disabled={selected.length >= 8} onClick={() => add(candidate)}><AvatarDisplay name={candidate.displayName} avatarUrl={candidate.avatarUrl} size={38} borderRadius="50%" /><span><strong>{candidate.displayName}</strong><small>{candidate.recommendationReason}</small><small>{candidate.signalScore} Signal Score · {candidate.activeSupporter ? "Active supporter" : candidate.follower ? "Follower" : "Contributor"}</small></span><Plus /></button>)}{page.nextCursor && <button className="secondary-cta people-load-more" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Loading…" : "Load more"}</button>}</>
                : <div className="top-eight-candidate-state"><p>{query ? "No supporters match this search." : "No eligible supporters are available yet."}</p></div>}</div>
        </section>

        <section className="top-eight-settings" aria-labelledby="top-eight-privacy-title"><div className="top-eight-manager-heading"><div><h3 id="top-eight-privacy-title">Visibility and rotation</h3><p>Public display still requires each selected supporter’s opt-in.</p></div></div>
          <div className="top-eight-rotate-action"><span><strong>Refresh unlocked positions</strong><small>{initial.lastRotatedAt ? `Last rotated ${new Date(initial.lastRotatedAt).toLocaleDateString()}` : "This has not been rotated yet."}</small></span><button className="secondary-cta" type="button" disabled={saving || rotating} onClick={() => void rotate()}>{rotating ? "Rotating…" : "Rotate unlocked now"}</button></div>
          <label><span><strong>Show Top 8 publicly</strong><small>Only opted-in selections appear.</small></span><input type="checkbox" checked={publicEnabled} onChange={(event) => setPublicEnabled(event.target.checked)} /></label>
          <label><span><strong>Monthly suggestions</strong><small>Review new recommendations each month.</small></span><input type="checkbox" checked={monthlySuggestions} onChange={(event) => { setMonthlySuggestions(event.target.checked); if (!event.target.checked) setAutomaticRotation(false); }} /></label>
          <label><span><strong>Automatic monthly rotation</strong><small>Locked positions stay unchanged.</small></span><input type="checkbox" checked={automaticRotation} disabled={!monthlySuggestions} onChange={(event) => setAutomaticRotation(event.target.checked)} /></label>
        </section>
        {saveError && <div className="top-eight-save-error" role="alert">{saveError}</div>}
      </div>
      <div className="modal-footer top-eight-manager-footer"><button className="secondary-cta" type="button" onClick={attemptClose}>Cancel</button><button className="gradient-cta" type="button" disabled={!dirty || saving} onClick={() => void save()}>{saving ? "Saving…" : "Save Top 8"}</button></div>
    </section>
  </div>;
}

function candidateToMember(candidate: CreatorTopEightCandidateResponse, position: number): CreatorTopEightMemberResponse {
  return { ...candidate, position };
}

function normalizePositions(members: CreatorTopEightMemberResponse[]): CreatorTopEightMemberResponse[] {
  return members.map((member, index) => ({ ...member, position: index + 1 }));
}

function dedupeCandidates(candidates: CreatorTopEightCandidateResponse[]): CreatorTopEightCandidateResponse[] {
  return Array.from(new Map(candidates.map((candidate) => [candidate.userId, candidate])).values());
}
