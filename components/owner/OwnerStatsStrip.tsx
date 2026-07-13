"use client";

interface StatItem {
  label: string;
  value: number | string;
}

interface OwnerStatsStripProps {
  stats: StatItem[];
}

export default function OwnerStatsStrip({ stats }: OwnerStatsStripProps) {
  if (stats.length === 0) return null;

  return (
    <section
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${Math.min(stats.length, 6)}, 1fr)`,
        gap: 1,
        background: "var(--border)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: "var(--shadow-sm)",
        marginBottom: 32,
      }}
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          style={{
            background: "var(--surface)",
            padding: "18px 16px",
            textAlign: "center" as const,
          }}
        >
          <div
            style={{
              fontSize: "clamp(20px,2.5vw,26px)",
              fontWeight: 800,
              color: "var(--ink)",
              letterSpacing: "-.03em",
              lineHeight: 1,
              marginBottom: 4,
            }}
          >
            {stat.value}
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--muted)",
              textTransform: "uppercase" as const,
              letterSpacing: ".06em",
            }}
          >
            {stat.label}
          </div>
        </div>
      ))}
    </section>
  );
}

