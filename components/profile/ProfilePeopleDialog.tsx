"use client";

import { Check, Search, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ProfileListPageResponse, ProfileListUserResponse } from "@/lib/types/api";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";
import SignInPrompt from "@/components/auth/SignInPrompt";

export default function ProfilePeopleDialog({ profileId, kind, close }: { profileId: string; kind: "followers" | "following"; close: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<ProfileListPageResponse | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [changing, setChanging] = useState<string | null>(null);
  const [signInOpen, setSignInOpen] = useState(false);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key !== "Tab" || !ref.current) return;
      const controls = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), [tabindex='0']"));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = overflow; previous?.focus(); };
  }, [close]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPage(null);
      setError("");
      void apiClient.get<ProfileListPageResponse>(`/api/v1/profiles/${profileId}/${kind}?q=${encodeURIComponent(query)}&limit=30`, { signal: controller.signal }).then(setPage).catch((reason) => {
        if (!controller.signal.aborted) setError(reason instanceof ApiError ? reason.message : "People could not be loaded");
      });
    }, 180);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [kind, profileId, query, reload]);

  const loadMore = async () => {
    if (!page?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await apiClient.get<ProfileListPageResponse>(`/api/v1/profiles/${profileId}/${kind}?q=${encodeURIComponent(query)}&limit=30&cursor=${encodeURIComponent(page.nextCursor)}`);
      setPage((current) => current ? { items: [...current.items, ...next.items], nextCursor: next.nextCursor } : next);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "More people could not be loaded");
    } finally {
      setLoadingMore(false);
    }
  };

  const changeFollow = async (person: ProfileListUserResponse) => {
    if (!getAuthState().userId && !(process.env.NODE_ENV === "development" && getDevIdentity().userId)) {
      setSignInOpen(true);
      return;
    }
    if (changing) return;
    setChanging(person.id);
    setError("");
    try {
      if (person.followedByViewer) await apiClient.delete(`/api/fan/creators/${person.id}/follow`);
      else await apiClient.post(`/api/fan/creators/${person.id}/follow`);
      setPage((current) => current ? { ...current, items: current.items.map((item) => item.id === person.id ? { ...item, followedByViewer: !item.followedByViewer } : item) } : current);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Follow state could not be changed");
    } finally {
      setChanging(null);
    }
  };

  return <><div className="modal-backdrop profile-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><section ref={ref} tabIndex={-1} className="modal profile-dialog" role="dialog" aria-modal="true" aria-labelledby="public-people-title"><div className="modal-head"><h2 id="public-people-title">{kind === "followers" ? "Followers" : "Following"}</h2><button type="button" className="profile-icon-action" onClick={close} aria-label="Close"><X /></button></div><label className="people-dialog-search"><Search /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${kind}`} /></label><div className="people-dialog-list" aria-live="polite">{error ? <div className="empty-state"><Users /><h2>Could not load people</h2><p>{error}</p><button className="secondary-cta" type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></div> : !page ? Array.from({ length: 4 }, (_, index) => <div className="people-skeleton" key={index} />) : page.items.length ? <>{page.items.map((person) => <div className="people-row" key={person.id}><button type="button" onClick={() => { close(); window.location.assign(`/c/${person.id}`); }}><span className="avatar avatar-0 avatar-md" role="img" aria-label={`${person.displayName} avatar`} /><span><strong>{person.displayName}{person.verified && <Check />}</strong><small>@{person.username}{person.mutualFollow ? " · Friend" : ""}</small></span></button><button type="button" disabled={changing === person.id} className={person.followedByViewer ? "following" : "gradient-cta"} onClick={() => void changeFollow(person)}>{changing === person.id ? "Saving…" : person.followedByViewer ? "Following" : "Follow"}</button></div>)}{page.nextCursor && <button className="secondary-cta people-load-more" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Loading…" : "Load more"}</button>}</> : <div className="empty-state"><Users /><h2>No {kind}</h2><p>{query ? "Try another search." : "No people to show yet."}</p></div>}</div></section></div>{signInOpen && <SignInPrompt action="follow this profile" close={() => setSignInOpen(false)} />}</>;
}
