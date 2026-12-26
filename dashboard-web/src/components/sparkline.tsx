interface SparklineProps {
  readonly values: readonly number[];
  readonly color?: string;
  readonly max?: number;
  readonly compact?: boolean;
}

export default function Sparkline({
  values,
  color = "#3b82f6",
  max = 100,
  compact = false,
}: SparklineProps) {
  const w = 160;
  const h = compact ? 24 : 38;
  const data = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
  const step = w / Math.max(1, data.length - 1);

  const points = data.map((v, i) => {
    const clamped = Math.max(0, Math.min(max, v));
    const x = i * step;
    const y = h - (clamped / max) * (h - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(" L ")}`;
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={compact ? "h-6 w-28 shrink-0" : "h-9 w-full"}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={areaPath} fill={color} fillOpacity={0.22} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
