import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/helpers';
import { useI18n } from '../../context/LanguageContext';

export default function Pagination({ page, totalPages, onChange, totalItems, pageSize }) {
  const { t } = useI18n();
  if (totalPages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);
  const pages = [];
  for (let p = 1; p <= totalPages; p += 1) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  const btn = 'grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-medium transition';
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
      <p className="text-sm text-slate-500">{t('common.showing', { from, to, total: totalItems })}</p>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} className={cn(btn, 'text-slate-500 hover:bg-slate-100 disabled:opacity-40')} aria-label={t('common.prevPage')}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              className={cn(btn, p === page ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100')}
            >
              {p}
            </button>
          ),
        )}
        <button type="button" onClick={() => onChange(page + 1)} disabled={page === totalPages} className={cn(btn, 'text-slate-500 hover:bg-slate-100 disabled:opacity-40')} aria-label={t('common.nextPage')}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
