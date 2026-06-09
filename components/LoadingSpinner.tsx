export default function LoadingSpinner() {
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "80px 24px", minHeight: 200 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--border)", borderTopColor: "var(--purple)", animation: "spin 0.75s linear infinite" }} />
        <span style={{ fontSize: 13, color: "var(--faint)", fontWeight: 500 }}>Loading…</span>
      </div>
    </div>
  );
}
