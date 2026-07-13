"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";

interface Preferences {
  privateAccount: boolean;
  activityStatus: boolean;
  notifications: boolean;
  autoplay: boolean;
  reducedMotion: boolean;
}

const defaults: Preferences = {
  privateAccount: false,
  activityStatus: true,
  notifications: true,
  autoplay: true,
  reducedMotion: false,
};

export default function SafetySettings() {
  const [preferences, setPreferences] = useState(defaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      const stored = localStorage.getItem("afterglow_preferences");
      if (!stored) return;
      try { setPreferences({ ...defaults, ...JSON.parse(stored) }); } catch { localStorage.removeItem("afterglow_preferences"); }
    });
  }, []);

  const update = (key: keyof Preferences) => {
    const next = { ...preferences, [key]: !preferences[key] };
    setPreferences(next);
    localStorage.setItem("afterglow_preferences", JSON.stringify(next));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const options: { key: keyof Preferences; label: string; detail: string }[] = [
    { key: "privateAccount", label: "Private account", detail: "Limit profile visibility where supported." },
    { key: "activityStatus", label: "Activity status", detail: "Show when you are available for creator activity." },
    { key: "notifications", label: "Notifications", detail: "Allow in-app activity and system notices." },
    { key: "autoplay", label: "Autoplay media", detail: "Automatically play muted clips and live previews." },
    { key: "reducedMotion", label: "Reduced motion", detail: "Minimize non-essential interface movement." },
  ];

  return <>
    <section className="card-surface" style={{ overflow: "hidden" }}>
      <div style={{ padding: "18px 24px", borderBottom: "1px solid var(--border)" }}><h2 style={{ fontSize: 16 }}>Privacy &amp; playback</h2></div>
      <div>{options.map((option) => <div key={option.key} style={{ minHeight: 72, padding: "14px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}><div><strong>{option.label}</strong><p style={{ color: "var(--muted)", fontSize: 13, marginTop: 3 }}>{option.detail}</p></div><button type="button" className={`btn btn-sm ${preferences[option.key] ? "btn-primary" : "btn-secondary"}`} role="switch" aria-checked={preferences[option.key]} onClick={() => update(option.key)}>{preferences[option.key] ? "On" : "Off"}</button></div>)}</div>
      <div aria-live="polite" className="sr-only">{saved ? "Preference saved" : ""}</div>
    </section>
    <section className="card-surface" style={{ padding: 24 }}>
      <h2 style={{ fontSize: 16, marginBottom: 14 }}>Security &amp; safety</h2>
      <div style={{ display: "grid", gap: 10 }}>
        <button className="btn btn-secondary" disabled><Icon name="shield" /> Security settings <span style={{ color: "var(--faint)" }}>Backend contract required</span></button>
        <button className="btn btn-secondary" disabled>Muted accounts <span style={{ color: "var(--faint)" }}>Backend contract required</span></button>
        <button className="btn btn-secondary" disabled>Blocked accounts <span style={{ color: "var(--faint)" }}>Management endpoint required</span></button>
        <button className="btn btn-secondary" disabled>Download your data <span style={{ color: "var(--faint)" }}>Export endpoint required</span></button>
        <button className="btn btn-secondary" disabled>Help &amp; reporting <span style={{ color: "var(--faint)" }}>Support destination required</span></button>
      </div>
    </section>
    <section className="card-surface" style={{ padding: 24, borderColor: "var(--danger-border)" }}>
      <h2 style={{ fontSize: 16, color: "var(--danger)", marginBottom: 8 }}>Delete account</h2>
      <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 14 }}>Account deletion is unavailable until the authenticated deletion contract is implemented. No destructive action is simulated.</p>
      <button className="btn btn-danger" disabled>Delete account unavailable</button>
    </section>
  </>;
}



