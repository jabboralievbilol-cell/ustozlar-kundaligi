import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  ChartColumn,
  CircleAlert,
  History,
  PenLine,
  School,
  Star,
  Table2,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { SUBJECTS } from '../data/constants';
import { getQuarter, getSchoolYear, greetingKey, isInSchoolYear, toISODate } from '../utils/date';
import { average, countByLevel, GRADE_LEVELS, GRADE_MAX, gradeLevel, LEVEL_STYLES } from '../utils/grades';
import { attendanceKey, cn, formatPercent, fullName, percent, sortClasses } from '../utils/helpers';
import { studentAttendanceStats, studentAverages, summarizeRecord } from '../utils/stats';
import { Card, CardHeader } from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';
import Avatar from '../components/ui/Avatar';
import GradeChip, { AverageBadge } from '../components/ui/GradeChip';
import EmptyState from '../components/ui/EmptyState';
import { attendanceTone } from '../components/ui/ProgressBar';
import AttendanceTrendChart from '../components/dashboard/AttendanceTrendChart';
import ActivityFeed from '../components/dashboard/ActivityFeed';

export default function Dashboard() {
  const { classes, students, grades, attendance, activities, profile, classMap } = useData();
  const { t, formatLongDate, formatDate, subjectName, quarterName } = useI18n();
  const navigate = useNavigate();
  const today = toISODate();
  const schoolYear = getSchoolYear();
  const currentQuarter = getQuarter(today);

  const [gradeScope, setGradeScope] = useState('quarter');
  const [trendView, setTrendView] = useState('chart');
  const [studentsTab, setStudentsTab] = useState('top');

  const yearGrades = useMemo(() => grades.filter((g) => isInSchoolYear(g.date, schoolYear)), [grades, schoolYear.start]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Bugungi davomat */
  const todayStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    const perClass = sortClasses(classes).map((cls) => {
      const classStudents = students.filter((s) => s.classId === cls.id);
      const record = attendance[attendanceKey(cls.id, today)];
      let p = 0;
      let a = 0;
      if (record) {
        for (const s of classStudents) {
          if (record.records[s.id] === 'present') p += 1;
          else if (record.records[s.id] === 'absent') a += 1;
        }
      }
      present += p;
      absent += a;
      return { cls, total: classStudents.length, present: p, absent: a, marked: Boolean(record) };
    });
    return { present, absent, unmarked: Math.max(0, students.length - present - absent), perClass };
  }, [classes, students, attendance, today]);

  const todayRate = percent(todayStats.present, todayStats.present + todayStats.absent);

  /* Oxirgi 10 kunlik davomat */
  const trend = useMemo(() => {
    const classIds = new Set(classes.map((c) => c.id));
    const byDate = new Map();
    for (const record of Object.values(attendance)) {
      if (!classIds.has(record.classId)) continue;
      const s = summarizeRecord(record);
      const entry = byDate.get(record.date) || { present: 0, total: 0 };
      entry.present += s.present;
      entry.total += s.total;
      byDate.set(record.date, entry);
    }
    return [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-10)
      .map(([date, e]) => ({ date, ...e, pct: e.total ? (e.present / e.total) * 100 : 0 }));
  }, [attendance, classes]);

  const trendAverage = average(trend.map((d) => d.pct));

  /* Baholar statistikasi */
  const scopedGrades = useMemo(
    () => (gradeScope === 'quarter' ? yearGrades.filter((g) => getQuarter(g.date) === currentQuarter) : yearGrades),
    [gradeScope, yearGrades, currentQuarter],
  );
  const distribution = useMemo(() => countByLevel(scopedGrades.map((g) => g.value)), [scopedGrades]);
  const maxCount = Math.max(1, ...Object.values(distribution));
  const subjectAverages = useMemo(
    () => SUBJECTS.map((id) => ({ id, avg: average(scopedGrades.filter((g) => g.subject === id).map((g) => g.value)) })),
    [scopedGrades],
  );
  const overallAverage = average(yearGrades.map((g) => g.value));

  /* O‘quvchilar reytingi */
  const ranking = useMemo(() => {
    const avgs = studentAverages(yearGrades);
    const att = studentAttendanceStats(attendance);
    return students
      .map((s) => {
        const a = att.get(s.id);
        return { student: s, avg: avgs.get(s.id)?.avg ?? null, attendance: a ? percent(a.present, a.total) : null };
      })
      .filter((r) => r.avg != null);
  }, [students, yearGrades, attendance]);
  const topStudents = useMemo(() => [...ranking].sort((a, b) => b.avg - a.avg).slice(0, 6), [ranking]);
  const attentionStudents = useMemo(
    () =>
      ranking
        .filter((r) => r.avg < 6.5 || (r.attendance != null && r.attendance < 85))
        .sort((a, b) => a.avg - b.avg)
        .slice(0, 6),
    [ranking],
  );
  const rankingList = studentsTab === 'top' ? topStudents : attentionStudents;

  return (
    <div className="space-y-6">
      {/* Xush kelibsiz banner */}
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-blue-600 via-blue-700 to-navy-800 p-6 text-white shadow-xl shadow-blue-900/20 sm:p-8">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-40 -bottom-24 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />
        <svg className="pointer-events-none absolute top-0 right-0 hidden h-full opacity-[0.12] md:block" viewBox="0 0 300 200" fill="none" aria-hidden="true">
          <circle cx="250" cy="40" r="90" stroke="white" strokeWidth="1.5" />
          <circle cx="250" cy="40" r="130" stroke="white" strokeWidth="1.5" />
          <circle cx="250" cy="40" r="170" stroke="white" strokeWidth="1.5" />
        </svg>
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-100">{t(`greeting.${greetingKey()}`)}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{t('dashboard.welcome', { name: profile.firstName })}</h1>
            <p className="mt-2 max-w-xl text-sm text-blue-100/90">
              {formatLongDate(today)} · {quarterName(currentQuarter)} · {t('common.schoolYear', { start: schoolYear.startYear, end: schoolYear.endYear })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="white" icon={CalendarCheck} onClick={() => navigate('/davomat')}>
              {t('dashboard.takeAttendance')}
            </Button>
            <Button variant="light" icon={PenLine} onClick={() => navigate('/baholash')}>
              {t('dashboard.giveGrades')}
            </Button>
          </div>
        </div>
      </section>

      {/* Asosiy ko‘rsatkichlar */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('dashboard.stats.totalStudents')}
          value={students.length}
          icon={Users}
          tone="blue"
          hint={t('dashboard.stats.inClasses', { n: classes.length })}
        />
        <StatCard
          label={t('dashboard.stats.presentToday')}
          value={todayStats.present}
          icon={UserCheck}
          tone="green"
          hint={
            <span className="inline-flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              <span className="font-semibold text-emerald-700">{formatPercent(todayRate)}</span> {t('dashboard.stats.rateLabel')}
            </span>
          }
        />
        <StatCard
          label={t('dashboard.stats.absentToday')}
          value={todayStats.absent}
          icon={UserX}
          tone="red"
          hint={
            todayStats.unmarked > 0
              ? t('dashboard.stats.unmarked', { n: todayStats.unmarked })
              : t('dashboard.stats.allMarked')
          }
        />
        <StatCard
          label={t('dashboard.stats.averageGrade')}
          value={overallAverage == null ? '—' : overallAverage.toFixed(1)}
          icon={Star}
          tone="orange"
          hint={t('dashboard.stats.gradesTotal', { n: yearGrades.length })}
        />
      </section>

      {/* Davomat */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('dashboard.attendanceStats')}
            subtitle={trendAverage != null ? t('dashboard.attendanceStatsHint', { n: trend.length, pct: trendAverage.toFixed(1) }) : undefined}
            icon={ChartColumn}
            action={
              <Tabs
                size="sm"
                value={trendView}
                onChange={setTrendView}
                items={[
                  { value: 'chart', label: t('common.chart'), icon: ChartColumn },
                  { value: 'table', label: t('common.table'), icon: Table2 },
                ]}
              />
            }
          />
          <div className="p-5">
            {trend.length === 0 ? (
              <EmptyState icon={CalendarCheck} title={t('dashboard.noAttendance')} description={t('dashboard.noAttendanceHint')} className="py-10" />
            ) : trendView === 'chart' ? (
              <AttendanceTrendChart data={trend} />
            ) : (
              <div className="scrollbar-thin max-h-64 overflow-auto rounded-xl border border-slate-100">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">{t('common.date')}</th>
                      <th className="px-4 py-2.5 text-right">{t('attendance.present')}</th>
                      <th className="px-4 py-2.5 text-right">{t('common.total')}</th>
                      <th className="px-4 py-2.5 text-right">{t('attendance.rate')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...trend].reverse().map((d) => (
                      <tr key={d.date} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 text-slate-700">{formatLongDate(d.date)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{d.present}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{d.total}</td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{d.pct.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={t('dashboard.todayAttendance')} subtitle={formatDate(today)} icon={CalendarCheck} iconTone="bg-emerald-50 text-emerald-600" />
          <div className="p-5">
            {/* Umumiy segmentli chiziq */}
            <div className="flex h-2 gap-0.5" role="img" aria-label={`${t('attendance.present')}: ${todayStats.present}, ${t('attendance.absent')}: ${todayStats.absent}`}>
              {[
                { value: todayStats.present, tone: 'bg-emerald-500' },
                { value: todayStats.absent, tone: 'bg-red-500' },
                { value: todayStats.unmarked, tone: 'bg-slate-200' },
              ]
                .filter((s) => s.value > 0)
                .map((s, i) => (
                  <div key={i} className={cn('h-full rounded-full', s.tone)} style={{ flexGrow: s.value }} />
                ))}
              {students.length === 0 && <div className="h-full flex-1 rounded-full bg-slate-100" />}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {t('attendance.present')} <b className="text-slate-800">{todayStats.present}</b>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                {t('attendance.absent')} <b className="text-slate-800">{todayStats.absent}</b>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-300" />
                {t('attendance.unmarked')} <b className="text-slate-800">{todayStats.unmarked}</b>
              </span>
            </div>

            <ul className="mt-5 space-y-3">
              {todayStats.perClass.length === 0 && <li className="py-6 text-center text-sm text-slate-500">{t('classes.empty')}</li>}
              {todayStats.perClass.map(({ cls, total, present, marked }) => {
                const pct = percent(present, total);
                return (
                  <li key={cls.id} className="flex items-center gap-3">
                    <span className="w-11 shrink-0 text-sm font-semibold text-slate-700">{cls.name}</span>
                    {marked ? (
                      <>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div className={cn('h-full rounded-full transition-[width] duration-500', attendanceTone(pct))} style={{ width: `${pct ?? 0}%` }} />
                        </div>
                        <span className="w-14 text-right text-xs text-slate-500 tabular-nums">
                          {present}/{total}
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-1 items-center justify-between gap-2">
                        <span className="text-xs font-medium text-orange-600">{t('attendance.notMarked')}</span>
                        <Link
                          to={`/davomat?class=${cls.id}&date=${today}`}
                          className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
                        >
                          {t('attendance.markNow')} →
                        </Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
      </section>

      {/* Baholar va faoliyat */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader
            title={t('dashboard.gradeStats')}
            subtitle={t('dashboard.gradesCount', { n: scopedGrades.length })}
            icon={Star}
            iconTone="bg-orange-50 text-orange-600"
            action={
              <Tabs
                size="sm"
                value={gradeScope}
                onChange={setGradeScope}
                items={[
                  { value: 'quarter', label: t('dashboard.scopeQuarter') },
                  { value: 'year', label: t('dashboard.scopeYear') },
                ]}
              />
            }
          />
          <div className="space-y-4 p-5">
            {GRADE_LEVELS.map(({ id, range }) => {
              const count = distribution[id];
              const share = percent(count, scopedGrades.length);
              return (
                <div key={id} className="group relative flex items-center gap-3">
                  <GradeChip value={range} level={id} size="sm" className="w-12" />
                  <span className="w-24 shrink-0 text-sm text-slate-600">{t(`grades.labels.${id}`)}</span>
                  <div className="relative h-6 flex-1">
                    <div
                      className={cn('absolute inset-y-1.5 left-0 rounded-r transition-[width] duration-500', LEVEL_STYLES[id].bar)}
                      style={{ width: `${(count / maxCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-sm font-semibold text-slate-800 tabular-nums">{count}</span>
                  <span className="pointer-events-none absolute -top-8 right-0 z-10 rounded-lg bg-slate-900 px-2.5 py-1 text-xs whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                    {t('dashboard.shareOfGrades', { pct: formatPercent(share) })}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="border-t border-slate-100 px-5 py-4">
            <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">{t('dashboard.bySubject')}</p>
            <ul className="space-y-2.5">
              {subjectAverages.map(({ id, avg }) => (
                <li key={id} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 truncate text-sm text-slate-600" title={subjectName(id)}>
                    {subjectName(id)}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blue-100">
                    <div className="h-full rounded-full bg-blue-600 transition-[width] duration-500" style={{ width: `${avg ? (avg / GRADE_MAX) * 100 : 0}%` }} />
                  </div>
                  <AverageBadge value={avg} level={gradeLevel(avg)} digits={1} className="h-6 min-w-10 text-xs" />
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={studentsTab === 'top' ? t('dashboard.topStudents') : t('dashboard.attentionStudents')}
            subtitle={studentsTab === 'top' ? t('dashboard.topStudentsHint') : t('dashboard.attentionHint')}
            icon={studentsTab === 'top' ? Trophy : CircleAlert}
            iconTone={studentsTab === 'top' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}
            action={
              <Tabs
                size="sm"
                value={studentsTab}
                onChange={setStudentsTab}
                items={[
                  { value: 'top', label: t('dashboard.tabTop') },
                  { value: 'attention', label: t('dashboard.tabAttention') },
                ]}
              />
            }
          />
          {rankingList.length === 0 ? (
            <EmptyState icon={Users} title={t('dashboard.noStudentsInList')} className="py-12" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {rankingList.map(({ student, avg, attendance: att }, i) => (
                <li key={student.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50">
                  <span
                    className={cn(
                      'grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold',
                      studentsTab === 'top' && i === 0 && 'bg-amber-100 text-amber-700',
                      studentsTab === 'top' && i === 1 && 'bg-slate-200 text-slate-700',
                      studentsTab === 'top' && i === 2 && 'bg-orange-100 text-orange-700',
                      (studentsTab !== 'top' || i > 2) && 'text-slate-400',
                    )}
                  >
                    {i + 1}
                  </span>
                  <Avatar firstName={student.firstName} lastName={student.lastName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">{fullName(student)}</p>
                    <p className="text-xs text-slate-500">
                      {classMap.get(student.classId)?.name} · {t('attendance.short')}: {formatPercent(att, 0)}
                    </p>
                  </div>
                  <AverageBadge value={avg} level={gradeLevel(avg)} />
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-slate-100 px-5 py-3">
            <Link to="/oquvchilar" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 transition hover:gap-2 hover:text-blue-700">
              {t('dashboard.allStudents')} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>

        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader title={t('dashboard.recentActivity')} subtitle={t('dashboard.recentActivityHint')} icon={History} iconTone="bg-violet-50 text-violet-600" />
          <ActivityFeed activities={activities} />
        </Card>
      </section>

      {/* Sinflar qisqacha */}
      {classes.length === 0 && (
        <Card>
          <EmptyState
            icon={School}
            title={t('classes.empty')}
            description={t('classes.emptyHint')}
            action={
              <Button icon={School} onClick={() => navigate('/sinflar')}>
                {t('classes.add')}
              </Button>
            }
          />
        </Card>
      )}
    </div>
  );
}
