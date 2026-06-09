"use client";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <span style={{ fontSize: 14, color: "var(--danger)", lineHeight: 1.5 }}>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-ghost btn-sm" style={{ color: "var(--danger)", flexShrink: 0 }}>
          Retry
        </button>
      )}
    </div>
  );
}
