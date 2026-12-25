import { useI18n } from '../../context/LanguageContext';
import { formatShortDate } from '../../utils/date';
import { cn } from '../../utils/helpers';

const TICKS = [0, 25, 50, 75, 100];

/** Oxirgi kunlar davomati: bitta seriya, 0 dan boshlanadigan ustunli diagramma. */
export default function AttendanceTrendChart({ data }) {
  const { t, formatLongDate, weekdayShort } = useI18n();
  const lastIndex = data.length - 1;

  return (
    <div className="select-none">
      <div className="relative ml-10 h-56">
        {TICKS.map((tick) => (
          <div key={tick} className="absolute inset-x-0" style={{ bottom: `${tick}%` }}>
            <div className={cn('border-t', tick === 0 ? 'border-slate-300' : 'border-slate-100')} />
            <span className="absolute -left-10 w-8 -translate-y-1/2 text-right text-[11px] text-slate-400 tabular-nums">{tick}%</span>
          </div>
        ))}

        <div className="absolute inset-0 flex items-end">
          {data.map((d, i) => (
            <div
              key={d.date}
              tabIndex={0}
              aria-label={`${formatLongDate(d.date)}: ${d.pct.toFixed(1)}%`}
              className="group relative flex h-full flex-1 items-end justify-center outline-none"
            >
              <div className="absolute inset-x-1 inset-y-0 rounded-lg transition-colors group-hover:bg-slate-100/70 group-focus-visible:bg-slate-100/70" />
              <div
                className={cn(
                  'relative w-[min(24px,55%)] rounded-t transition-[height,background-color] duration-500',
                  i === lastIndex ? 'bg-blue-600' : 'bg-blue-400 group-hover:bg-blue-500',
                )}
                style={{ height: `${d.pct}%` }}
              />
              {i === lastIndex && (
                <span className="absolute text-xs font-semibold text-slate-700 tabular-nums" style={{ bottom: `calc(${d.pct}% + 6px)` }}>
                  {Math.round(d.pct)}%
                </span>
              )}
              <div
                className={cn(
                  'pointer-events-none absolute z-10 w-max rounded-xl bg-slate-900 px-3 py-2 text-xs text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100',
                  i >= data.length / 2 ? 'right-1/2' : 'left-1/2',
                )}
                style={{ bottom: `calc(${Math.min(d.pct, 70)}% + 28px)` }}
              >
                <p className="font-semibold">{formatLongDate(d.date)}</p>
                <p className="mt-1 text-slate-300">
                  {t('dashboard.chart.rate')}: <span className="font-semibold text-white">{d.pct.toFixed(1)}%</span>
                </p>
                <p className="text-slate-300">
                  {t('dashboard.chart.presentOf', { present: d.present, total: d.total })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 ml-10 flex">
        {data.map((d, i) => (
          <div key={d.date} className={cn('min-w-0 flex-1 text-center leading-tight', (lastIndex - i) % 2 === 1 && 'max-sm:invisible')}>
            <p className={cn('text-[11px] whitespace-nowrap tabular-nums max-sm:-mx-3', i === lastIndex ? 'font-semibold text-slate-700' : 'text-slate-500')}>{formatShortDate(d.date)}</p>
            <p className="text-[10px] text-slate-400">{weekdayShort(d.date)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
