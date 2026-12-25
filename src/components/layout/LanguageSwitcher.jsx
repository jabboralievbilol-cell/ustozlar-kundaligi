import { useCallback, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useI18n } from '../../context/LanguageContext';
import { useClickOutside } from '../../hooks/useClickOutside';
import { LANGUAGES } from '../../data/constants';
import { cn } from '../../utils/helpers';

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);
  const current = LANGUAGES.find((l) => l.code === lang);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-10 items-center gap-1.5 rounded-xl border px-2.5 text-sm font-semibold transition',
          open ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('topbar.language')}
      >
        <Globe className="h-4 w-4" />
        <span>{current.short}</span>
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-48 animate-scale-in overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10" role="menu">
          <p className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{t('topbar.language')}</p>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="menuitemradio"
              aria-checked={l.code === lang}
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition',
                l.code === lang ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-700 hover:bg-slate-50',
              )}
            >
              <span className={cn('grid h-6 w-8 place-items-center rounded-md text-[11px] font-bold', l.code === lang ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500')}>
                {l.short}
              </span>
              <span className="flex-1">{l.label}</span>
              {l.code === lang && <Check className="h-4 w-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
