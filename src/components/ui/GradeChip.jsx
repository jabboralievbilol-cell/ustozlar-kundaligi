import { gradeLevel, LEVEL_STYLES } from '../../utils/grades';
import { cn } from '../../utils/helpers';

const SIZES = {
  xs: 'h-6 min-w-6 rounded-md text-xs',
  sm: 'h-7 min-w-7 rounded-md text-[13px]',
  md: 'h-9 min-w-9 rounded-lg text-sm',
  lg: 'h-11 min-w-11 rounded-xl text-lg',
};

/** Rangli baho belgisi. Rangi bahodan aniqlanadi yoki `level` bilan beriladi (masalan, «9–10» oralig‘i uchun). */
export default function GradeChip({ value, level = gradeLevel(value), size = 'sm', title, className }) {
  const style = LEVEL_STYLES[level];
  const classes = cn(
    'inline-grid shrink-0 place-items-center px-1.5 font-bold tabular-nums',
    style ? style.solid : 'bg-slate-100 text-slate-400',
    SIZES[size],
    className,
  );
  return (
    <span title={title} className={classes}>
      {value ?? '—'}
    </span>
  );
}

/** O‘rtacha baho uchun yumshoq rangli belgi. */
export function AverageBadge({ value, level, digits = 2, className }) {
  const style = level ? LEVEL_STYLES[level] : null;
  return (
    <span
      className={cn(
        'inline-flex h-7 min-w-12 items-center justify-center rounded-lg px-2 text-[13px] font-semibold tabular-nums ring-1 ring-inset',
        style ? style.soft : 'bg-slate-50 text-slate-400 ring-slate-200',
        className,
      )}
    >
      {value == null ? '—' : value.toFixed(digits)}
    </span>
  );
}
