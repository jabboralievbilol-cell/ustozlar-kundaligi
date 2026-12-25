import { cn } from '../../utils/helpers';

const TONES = {
  blue: 'bg-blue-50 text-blue-600 ring-blue-100',
  green: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  red: 'bg-red-50 text-red-600 ring-red-100',
  orange: 'bg-orange-50 text-orange-600 ring-orange-100',
  violet: 'bg-violet-50 text-violet-600 ring-violet-100',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function StatCard({ label, value, icon: Icon, tone = 'blue', hint, children, className, valueClassName }) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 shadow-slate-200/50 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/80',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        <div className="min-w-0">
          <p className="text-[13px] leading-snug font-medium break-words text-slate-500 sm:text-sm">{label}</p>
          <p className={cn('mt-2 leading-none font-bold tracking-tight text-slate-900', valueClassName || 'text-2xl sm:text-[28px]')}>{value}</p>
        </div>
        {Icon && (
          <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 sm:h-11 sm:w-11 sm:rounded-xl transition-transform duration-200 group-hover:scale-110', TONES[tone])}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
        )}
      </div>
      {hint && <div className="mt-3 text-xs text-slate-500">{hint}</div>}
      {children}
    </div>
  );
}
