import { NavLink } from 'react-router-dom';
import { Award, CalendarCheck, GraduationCap, LayoutDashboard, LogOut, PenLine, School, UserRound, Users, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { useSignOut } from '../../hooks/useSignOut';
import { cn } from '../../utils/helpers';
import Avatar from '../ui/Avatar';

export const NAV_ITEMS = [
  { to: '/', key: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/davomat', key: 'attendance', icon: CalendarCheck },
  { to: '/baholash', key: 'grading', icon: PenLine },
  { to: '/chorak-baholari', key: 'quarters', icon: Award },
  { to: '/sinflar', key: 'classes', icon: School },
  { to: '/oquvchilar', key: 'students', icon: Users },
  { to: '/profil', key: 'profile', icon: UserRound },
];

export default function Sidebar({ open, onClose }) {
  const { profile, students, classes } = useData();
  const { t, teacherTitle } = useI18n();
  const logout = useSignOut();

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden print:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-navy-900 text-slate-300 transition-transform duration-300 ease-out lg:translate-x-0 print:hidden',
          open ? 'translate-x-0 shadow-2xl shadow-navy-950/40 lg:shadow-none' : '-translate-x-full',
        )}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute bottom-10 -left-20 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <div className="relative flex h-[72px] items-center justify-between gap-3 border-b border-white/[0.06] px-6">
          <NavLink to="/" onClick={onClose} className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-linear-to-br from-blue-500 to-blue-700 shadow-lg shadow-blue-900/50 ring-1 ring-white/10">
              <GraduationCap className="h-5 w-5 text-white" />
            </span>
            <span>
              <span className="block text-[15px] leading-tight font-bold text-white">Ustozlar Kundaligi</span>
              <span className="block text-xs text-slate-400">{t('app.tagline')}</span>
            </span>
          </NavLink>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden" aria-label={t('common.close')}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="scrollbar-dark relative flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{t('nav.menu')}</p>
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ to, key, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                      isActive
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/50'
                        : 'text-slate-400 hover:bg-white/[0.06] hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={cn('h-[18px] w-[18px] shrink-0 transition-transform duration-150', !isActive && 'group-hover:scale-110')} />
                      <span className="truncate">{t(`nav.${key}`)}</span>
                      {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white/80" />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{t('nav.summary')}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xl font-bold text-white">{classes.length}</p>
                <p className="text-xs text-slate-400">{t('nav.classesCount')}</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white">{students.length}</p>
                <p className="text-xs text-slate-400">{t('nav.studentsCount')}</p>
              </div>
            </div>
          </div>
        </nav>

        <div className="relative flex items-center gap-1 border-t border-white/[0.06] p-4">
          <NavLink to="/profil" onClick={onClose} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.06]">
            <Avatar firstName={profile.firstName} lastName={profile.lastName} className="ring-2 ring-white/10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {profile.firstName} {profile.lastName}
              </p>
              <p className="truncate text-xs text-slate-400">{teacherTitle(profile.subject)}</p>
            </div>
          </NavLink>
          {logout && (
            <button
              type="button"
              onClick={logout}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label={t('auth.signOut')}
              title={t('auth.signOut')}
            >
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
