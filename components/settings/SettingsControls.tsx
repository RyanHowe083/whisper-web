import type { ReactNode } from "react";

export function SettingsCard({ title, description, children, tone = "default" }: { title: string; description?: string; children: ReactNode; tone?: "default" | "danger" }) {
  return <section className={`settings-card ${tone === "danger" ? "settings-danger" : ""}`}><header><div><h2>{title}</h2>{description && <p>{description}</p>}</div></header><div className="settings-card-body">{children}</div></section>;
}

export function ToggleSetting({ label, description, checked, onChange, disabled = false }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return <label className={`toggle-setting ${disabled ? "is-disabled" : ""}`}><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} disabled={disabled} /><i aria-hidden="true" /></label>;
}
