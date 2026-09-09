export function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-4">
      <p className="text-xs font-medium text-[var(--olho-ink-600)]">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-[var(--olho-ink-900)]">{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--olho-ink-600)]">{hint}</p>}
    </div>
  );
}
