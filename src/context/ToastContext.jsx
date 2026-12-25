import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CircleCheck, CircleX, Info, X } from 'lucide-react';
import { cn, uid } from '../utils/helpers';
import { useI18n } from './LanguageContext';

const ToastContext = createContext(null);

const TONES = {
  success: { icon: CircleCheck, className: 'text-emerald-600', bar: 'bg-emerald-500' },
  error: { icon: CircleX, className: 'text-red-600', bar: 'bg-red-500' },
  info: { icon: Info, className: 'text-blue-600', bar: 'bg-blue-500' },
};

export function ToastProvider({ children }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (type, message) => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      timers.current.set(id, setTimeout(() => dismiss(id), 3200));
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(
    () => ({
      success: (message) => push('success', message),
      error: (message) => push('error', message),
      info: (message) => push('info', message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 print:hidden">
        {toasts.map((toast) => {
          const tone = TONES[toast.type];
          const Icon = tone.icon;
          return (
            <div
              key={toast.id}
              role="status"
              className="pointer-events-auto relative flex w-full max-w-sm animate-slide-in-right items-start gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-3.5 pr-10 pl-4 shadow-xl shadow-slate-900/10"
            >
              <span className={cn('absolute inset-y-0 left-0 w-1', tone.bar)} />
              <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', tone.className)} />
              <p className="text-sm font-medium text-slate-700">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="absolute top-3 right-3 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast faqat ToastProvider ichida ishlatiladi');
  return ctx;
}
