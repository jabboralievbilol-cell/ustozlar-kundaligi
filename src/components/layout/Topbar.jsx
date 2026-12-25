import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, Menu, Search } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useClickOutside } from '../../hooks/useClickOutside';
import { STORAGE_KEYS } from '../../data/constants';
import { ACTIVITY_STYLES, describeActivity } from '../../utils/activity';
import { toISODate } from '../../utils/date';
import { cn } from '../../utils/helpers';
import Avatar from '../ui/Avatar';
import LanguageSwitcher from './LanguageSwitcher';
import { NAV_ITEMS } from './Sidebar';
import SyncStatus from './SyncStatus';

function Notifications() {
  const { activities } = useData();
  const i18n = useI18n();
  const { t, timeAgo } = i18n;
  const [seenAt, setSeenAt] = useLocalStorage(STORAGE_KEYS.notificationsSeen, 0);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const unread = activities.filter((a) => a.time > seenAt).length;
  const latest = activities.slice(0, 6);

  const toggle = () => {
    setOpen((v) => !v);
    if (!open) setSeenAt(Date.now());
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        className={cn(
          'relative grid h-10 w-10 place-items-center rounded-xl border transition',
          open ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700',
        )}
        aria-label={t('topbar.notifications')}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-[76px] z-50 animate-scale-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold text-slate-900">{t('topbar.notifications')}</p>
            <span className="text-xs text-slate-400">{t('topbar.latestCount', { n: latest.length })}</span>
          </div>
          {latest.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">{t('dashboard.noActivity')}</p>
          ) : (
            <ul className="scrollbar-thin max-h-96 divide-y divide-slate-100 overflow-y-auto">
              {latest.map((a) => {
                const style = ACTIVITY_STYLES[a.type] || ACTIVITY_STYLES.system;
                const Icon = style.icon;
                const { title, description } = describeActivity(a, i18n);
                return (
                  <li key={a.id} className="flex gap-3 px-4 py-3 transition hover:bg-slate-50">
                    <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1', style.tone)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800">{title}</p>
                      <p className="truncate text-xs text-slate-500">{description}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{timeAgo(a.time)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link to="/" onClick={close} className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-blue-600 transition hover:bg-blue-50">
            {t('topbar.viewAll')}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function Topbar({ onMenuClick }) {
  const { profile } = useData();
  const { t, formatLongDate, teacherTitle } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const current = useMemo(
    () => NAV_ITEMS.find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))),
    [location.pathname],
  );

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/oquvchilar?q=${encodeURIComponent(q)}` : '/oquvchilar');
    setQuery('');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl print:hidden">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenuClick}
          className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 lg:hidden"
          aria-label={t('topbar.openMenu')}
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1 md:flex-none">
          <p className="truncate text-base font-semibold text-slate-900">{current ? t(`nav.${current.key}`) : t('notFound.title')}</p>
          <p className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatLongDate(toISODate())}
          </p>
        </div>

        <form onSubmit={onSearch} className="mx-auto hidden w-full max-w-md md:block">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('topbar.searchPlaceholder')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm text-slate-700 transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 focus:outline-none"
            />
          </label>
        </form>

        <div className="flex items-center gap-2">
          <Link
            to="/oquvchilar"
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 md:hidden"
            aria-label={t('topbar.search')}
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>
          <SyncStatus />
          <LanguageSwitcher />
          <Notifications />
          <Link to="/profil" className="ml-1 hidden items-center gap-3 rounded-xl py-1 pr-2 pl-1 transition hover:bg-slate-100 sm:flex">
            <Avatar firstName={profile.firstName} lastName={profile.lastName} />
            <div className="hidden leading-tight xl:block">
              <p className="text-sm font-semibold text-slate-800">
                {profile.firstName} {profile.lastName}
              </p>
              <p className="text-xs text-slate-500">{teacherTitle(profile.subject)}</p>
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
