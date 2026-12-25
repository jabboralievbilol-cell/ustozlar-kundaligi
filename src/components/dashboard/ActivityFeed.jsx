import { History } from 'lucide-react';
import { useI18n } from '../../context/LanguageContext';
import { ACTIVITY_STYLES, describeActivity } from '../../utils/activity';
import { cn } from '../../utils/helpers';
import EmptyState from '../ui/EmptyState';

export default function ActivityFeed({ activities, limit = 7 }) {
  const i18n = useI18n();
  const { t, timeAgo } = i18n;
  const items = activities.slice(0, limit);

  if (items.length === 0) {
    return <EmptyState icon={History} title={t('dashboard.noActivity')} description={t('dashboard.noActivityHint')} className="py-10" />;
  }

  return (
    <ol className="relative px-5 py-4">
      {items.map((a, i) => {
        const style = ACTIVITY_STYLES[a.type] || ACTIVITY_STYLES.system;
        const Icon = style.icon;
        const { title, description } = describeActivity(a, i18n);
        return (
          <li key={a.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < items.length - 1 && <span className="absolute top-10 bottom-1 left-[17px] w-px bg-slate-200" />}
            <span className={cn('relative grid h-9 w-9 shrink-0 place-items-center rounded-full ring-4 ring-white', style.tone)}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-medium text-slate-800">{title}</p>
              {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
              <p className="mt-1 text-[11px] font-medium text-slate-400">{timeAgo(a.time)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
