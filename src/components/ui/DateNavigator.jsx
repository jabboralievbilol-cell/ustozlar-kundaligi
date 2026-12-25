import { ChevronLeft, ChevronRight } from 'lucide-react';
import { shiftISODate } from '../../utils/date';
import { cn } from '../../utils/helpers';
import { useI18n } from '../../context/LanguageContext';
import { Label } from './Field';

/** Sana tanlash: oldingi/keyingi kun tugmalari va kalendar. */
export default function DateNavigator({ id, label, value, onChange, min, max, className }) {
  const { t } = useI18n();
  const prev = shiftISODate(value, -1);
  const next = shiftISODate(value, 1);
  const btn =
    'grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700 disabled:pointer-events-none disabled:opacity-40';
  return (
    <div className={className}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <div className="flex gap-2">
        <button type="button" className={btn} onClick={() => onChange(prev)} disabled={min && prev < min} aria-label={t('common.prevDay')}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <input
          id={id}
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className={cn(
            'h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-sm transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 focus:outline-none',
          )}
        />
        <button type="button" className={btn} onClick={() => onChange(next)} disabled={max && next > max} aria-label={t('common.nextDay')}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
