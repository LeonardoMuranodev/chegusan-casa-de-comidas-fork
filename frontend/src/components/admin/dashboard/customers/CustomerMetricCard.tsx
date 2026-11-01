interface CustomerMetricCardProps {
  label: string;
  value: string;
  hint?: string;
}

export default function CustomerMetricCard({
  label,
  value,
  hint,
}: CustomerMetricCardProps) {
  return (
    <div className="rounded-2xl border border-cream/10 bg-white/5 px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-cream/50">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-cream">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-cream/50">{hint}</p>}
    </div>
  );
}
