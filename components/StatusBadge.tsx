const STATUS_MAP: Record<string, { cls: string; label: string }> = {
  CREATED: { cls: "chip chip-new", label: "New" },
  REPLIED: { cls: "chip chip-replied", label: "Replied" },
  STITCHED: { cls: "chip chip-public", label: "Public Answer" },
  REACTED: { cls: "chip chip-reacted", label: "Reacted" },
  EXPIRED: { cls: "chip", label: "Expired" },
};

export default function StatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status] ?? { cls: "chip", label: status };
  return <span className={config.cls}>{config.label}</span>;
}
