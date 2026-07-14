import type { ReactNode } from "react";

export function SettingsCard({ title, description, children, tone = "default" }: { title: string; description?: string; children: ReactNode; tone?: "default" | "danger" }) {
  return <section className={`settings-card ${tone === "danger" ? "settings-danger" : ""}`}><header><div><h2>{title}</h2>{description && <p>{description}</p>}</div></header><div className="settings-card-body">{children}</div></section>;
}

export function ToggleSetting({ label, description, checked, onChange, disabled = false }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return <label className={`toggle-setting ${disabled ? "is-disabled" : ""}`}><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} disabled={disabled} /><i aria-hidden="true" /></label>;
}

export function ChoiceSetting<T extends string>({ label, description, value, options, onChange }: { label: string; description?: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return <label className="choice-setting"><span><strong>{label}</strong>{description && <small>{description}</small>}</span><select value={value} onChange={(event) => onChange(event.target.value as T)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}
