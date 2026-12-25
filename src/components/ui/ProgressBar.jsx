import { cn } from '../../utils/helpers';

export default function ProgressBar({ value = 0, tone = 'bg-blue-600', track = 'bg-slate-100', className, height = 'h-2' }) {
  const width = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className={cn('w-full overflow-hidden rounded-full', track, height, className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', tone)} style={{ width: `${width}%` }} />
    </div>
  );
}

/** Davomat foiziga qarab rang tanlaydi. */
export function attendanceTone(pct) {
  if (pct == null) return 'bg-slate-300';
  if (pct >= 90) return 'bg-emerald-500';
  if (pct >= 75) return 'bg-orange-500';
  return 'bg-red-500';
}
