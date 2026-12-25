import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, DoorOpen, Pencil, Plus, School, Search, Trash2, UserRound, Users, UsersRound } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { getSchoolYear, isInSchoolYear } from '../utils/date';
import { average, gradeLevel } from '../utils/grades';
import { classGradient, cn, formatPercent, percent, sortClasses } from '../utils/helpers';
import { summarizeRecord } from '../utils/stats';
import PageHeader from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { AverageBadge } from '../components/ui/GradeChip';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ProgressBar, { attendanceTone } from '../components/ui/ProgressBar';
import ClassFormModal from '../components/modals/ClassFormModal';

export default function Classes() {
  const { classes, students, grades, attendance, profile, deleteClass } = useData();
  const { t } = useI18n();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(null); // { cls?: object, key: number }
  const [toDelete, setToDelete] = useState(null);
  const schoolYear = getSchoolYear();

  /* Har bir sinf bo‘yicha statistika */
  const stats = useMemo(() => {
    const studentClass = new Map(students.map((s) => [s.id, s.classId]));
    const result = new Map(classes.map((c) => [c.id, { count: 0, gradeValues: [], present: 0, total: 0 }]));
    for (const s of students) {
      const entry = result.get(s.classId);
      if (entry) entry.count += 1;
    }
    for (const g of grades) {
      if (!isInSchoolYear(g.date, schoolYear)) continue;
      result.get(studentClass.get(g.studentId))?.gradeValues.push(g.value);
    }
    for (const record of Object.values(attendance)) {
      const entry = result.get(record.classId);
      if (!entry) continue;
      const s = summarizeRecord(record);
      entry.present += s.present;
      entry.total += s.total;
    }
    for (const entry of result.values()) {
      entry.avg = average(entry.gradeValues);
      entry.attendance = percent(entry.present, entry.total);
    }
    return result;
  }, [classes, students, grades, attendance, schoolYear.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = useMemo(() => sortClasses(classes), [classes]);
  const visible = sorted.filter((c) => {
    const q = query.trim().toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || (c.leader || '').toLowerCase().includes(q);
  });

  const largest = sorted.reduce((best, c) => (!best || stats.get(c.id).count > stats.get(best.id).count ? c : best), null);
  const avgSize = classes.length ? students.length / classes.length : null;
  const deleteCount = toDelete ? stats.get(toDelete.id)?.count ?? 0 : 0;

  const openAdd = () => setForm({ cls: null, key: Date.now() });
  const openEdit = (cls) => setForm({ cls, key: Date.now() });

  return (
    <>
      <PageHeader
        title={t('classes.title')}
        description={t('classes.description')}
        actions={
          <Button icon={Plus} onClick={openAdd}>
            {t('classes.add')}
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={t('classes.total')} value={classes.length} icon={School} tone="blue" />
        <StatCard label={t('classes.avgSize')} value={avgSize == null ? '—' : avgSize.toFixed(1)} icon={UsersRound} tone="green" hint={t('classes.studentsTotal', { n: students.length })} />
        <StatCard
          label={t('classes.largest')}
          value={largest ? largest.name : '—'}
          icon={Users}
          tone="orange"
          hint={largest ? t('attendance.studentsCount', { n: stats.get(largest.id).count }) : undefined}
        />
      </div>

      <Card className="mb-6 p-4">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('classes.searchPlaceholder')}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 focus:outline-none"
          />
        </label>
      </Card>

      {classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={School}
            title={t('classes.empty')}
            description={t('classes.emptyHint')}
            action={
              <Button icon={Plus} onClick={openAdd}>
                {t('classes.add')}
              </Button>
            }
          />
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState icon={Search} title={t('common.nothingFound')} description={t('common.tryAnotherQuery')} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((cls) => {
            const s = stats.get(cls.id);
            const mine = (profile.classIds || []).includes(cls.id);
            return (
              <div
                key={cls.id}
                className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/50 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-lg font-bold text-white shadow-lg', classGradient(cls.name))}>
                      {cls.name}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-slate-900">{t('classes.className', { name: cls.name })}</h3>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-slate-500">
                        <UserRound className="h-3.5 w-3.5 shrink-0" />
                        {cls.leader || t('classes.noLeader')}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(cls)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                      aria-label={t('common.edit')}
                      title={t('common.edit')}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(cls)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label={t('common.delete')}
                      title={t('common.delete')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200/70 rounded-xl bg-slate-50 py-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{s.count}</p>
                    <p className="text-[11px] font-medium text-slate-500">{t('classes.studentsLabel')}</p>
                  </div>
                  <div className="flex flex-col items-center">
                    <AverageBadge value={s.avg} level={gradeLevel(s.avg)} digits={1} className="h-7" />
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">{t('common.average')}</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{formatPercent(s.attendance, 0)}</p>
                    <p className="text-[11px] font-medium text-slate-500">{t('attendance.short')}</p>
                  </div>
                </div>
                <ProgressBar value={s.attendance} tone={attendanceTone(s.attendance)} className="mt-3" height="h-1.5" />

                <div className="mt-4 flex flex-1 items-end justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {mine && (
                      <Badge tone="blue" icon={BadgeCheck}>
                        {t('classes.mine')}
                      </Badge>
                    )}
                    {cls.room && (
                      <Badge tone="slate" icon={DoorOpen}>
                        {t('classes.roomShort', { room: cls.room })}
                      </Badge>
                    )}
                  </div>
                  <Link
                    to={`/oquvchilar?class=${cls.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-600 transition-all hover:gap-2 hover:text-blue-700"
                  >
                    {t('classes.viewStudents')} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={openAdd}
            className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 p-5 text-slate-500 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-600"
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 transition group-hover:bg-blue-100">
              <Plus className="h-6 w-6" />
            </span>
            <span className="text-sm font-semibold">{t('classes.add')}</span>
          </button>
        </div>
      )}

      {form && <ClassFormModal key={form.key} cls={form.cls} onClose={() => setForm(null)} />}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          deleteClass(toDelete.id);
          toast.success(t('classes.deletedToast', { name: toDelete.name }));
        }}
        title={t('classes.deleteTitle', { name: toDelete?.name ?? '' })}
        message={deleteCount > 0 ? t('classes.deleteMessageWithStudents', { n: deleteCount }) : t('classes.deleteMessage')}
      />
    </>
  );
}
