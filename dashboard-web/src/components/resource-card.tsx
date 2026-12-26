import type { ReactNode } from "react";

interface ResourceCardProps {
  readonly title: string;
  readonly value: string;
  readonly subtitle: string;
  readonly icon: ReactNode;
  readonly percent?: number;
  readonly accent?: string;
  readonly badge?: string;
  readonly children?: ReactNode;
}

export default function ResourceCard({
  title,
  value,
  subtitle,
  icon,
  percent,
  accent = "#f6821f",
  badge,
  children,
}: ResourceCardProps) {
  return (
    <article className="kumo-surface rounded-lg p-4 transition-colors hover:border-[var(--kumo-line-strong)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--kumo-subtle)]">
          {title}
        </span>
        <div className="flex items-center gap-1.5">
          {badge && (
            <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-[var(--kumo-subtle)]">
              {badge}
            </span>
          )}
          <span className="text-[var(--kumo-muted)]">{icon}</span>
        </div>
      </div>

      <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-[var(--kumo-text)]">
        {value}
      </div>
      <p className="mt-0.5 text-[11px] text-[var(--kumo-muted)]">{subtitle}</p>

      {typeof percent === "number" && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/6">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.max(0, Math.min(100, percent))}%`,
              backgroundColor: accent,
            }}
          />
        </div>
      )}

      {children && <div className="mt-3">{children}</div>}
    </article>
  );
}
