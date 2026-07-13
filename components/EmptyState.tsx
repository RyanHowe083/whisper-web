import Icon, { type IconName } from "@/components/Icon";

interface EmptyStateProps {
  message: string;
  sub?: string;
  icon?: IconName;
}

export default function EmptyState({ message, sub, icon = "inbox" }: EmptyStateProps) {
  return (
    <div style={{ padding: "64px 24px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <div style={{ color: "var(--border-strong)", marginBottom: 4 }}><Icon name={icon} width={32} height={32} /></div>
      <p style={{ fontSize: 17, color: "var(--muted)", fontWeight: 600, margin: 0, letterSpacing: "-.01em" }}>{message}</p>
      {sub && <p style={{ fontSize: 14, color: "var(--faint)", margin: 0, maxWidth: 320, lineHeight: 1.5 }}>{sub}</p>}
    </div>
  );
}
