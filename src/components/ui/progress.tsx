export function ProgressBar({
  percent,
  label,
  colorClass = "bg-accent",
  className = "",
}: {
  percent: number;
  label: string;
  colorClass?: string;
  className?: string;
}) {
  const width = Math.max(0, Math.min(percent, 100));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={width}
      className={`h-2 overflow-hidden rounded-full bg-surface-2 ${className}`}
    >
      <div className={`h-full rounded-full transition-[width] ${colorClass}`} style={{ width: `${width}%` }} />
    </div>
  );
}
