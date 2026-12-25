import { useSyncExternalStore } from 'react';
import { CloudAlert, CloudCheck, CloudUpload, HardDrive } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { cn } from '../../utils/helpers';

const STATES = {
  synced: { icon: CloudCheck, className: 'text-emerald-600 max-sm:hidden' },
  saving: { icon: CloudUpload, className: 'text-blue-600 max-sm:hidden' },
  local: { icon: HardDrive, className: 'text-slate-500 max-sm:hidden' },
  error: { icon: CloudAlert, className: 'border border-red-200 bg-red-50 text-red-700' },
};

function Indicator({ sync }) {
  const { t } = useI18n();
  const status = useSyncExternalStore(sync.subscribe, sync.getStatus);
  const { icon: Icon, className } = STATES[status];
  const label = t(`cloud.status.${status}`);
  return (
    <button
      type="button"
      onClick={() => sync.flush().catch(() => {})}
      disabled={status !== 'error'}
      title={label}
      aria-label={label}
      data-sync={status}
      className={cn('inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap', className)}
    >
      <Icon className="h-[18px] w-[18px]" />
      <span className="hidden 2xl:inline">{label}</span>
    </button>
  );
}

/** Supabase’ga saqlanish holati. Xato bo‘lsa bosib qayta yuborish mumkin. */
export default function SyncStatus() {
  const { sync } = useData();
  return sync ? <Indicator sync={sync} /> : null;
}
