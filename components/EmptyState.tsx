interface EmptyStateProps {
  message: string;
  sub?: string;
  icon?: string;
}

export default function EmptyState({ message, sub, icon = "✦" }: EmptyStateProps) {
  return (
    <div style={{ padding: "64px 24px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <div style={{ fontSize: 32, color: "var(--border-strong)", marginBottom: 4 }}>{icon}</div>
      <p style={{ fontSize: 17, color: "var(--muted)", fontWeight: 600, margin: 0, letterSpacing: "-.01em" }}>{message}</p>
      {sub && <p style={{ fontSize: 14, color: "var(--faint)", margin: 0, maxWidth: 320, lineHeight: 1.5 }}>{sub}</p>}
    </div>
  );
}
