import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  History,
  Percent,
  RotateCcw,
  Save,
  School,
  Search,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatNumericDate, getSchoolYear, isSunday, toISODate } from '../utils/date';
import { attendanceKey, cn, formatPercent, fullName, percent, sortClasses, sortStudents } from '../utils/helpers';
import { studentAttendanceStats, summarizeRecord } from '../utils/stats';
import PageHeader from '../components/ui/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import { Select } from '../components/ui/Field';
import DateNavigator from '../components/ui/DateNavigator';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ProgressBar, { attendanceTone } from '../components/ui/ProgressBar';

const HISTORY_STEP = 8;

export default function Attendance() {
  const { classes, students, attendance, saveAttendance } = useData();
  const { t, formatLongDate, formatDate, weekday } = useI18n();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const today = toISODate();
  const schoolYear = getSchoolYear();
  const sortedClasses = useMemo(() => sortClasses(classes), [classes]);

  const [classId, setClassId] = useState(() => searchParams.get('class') || '');
  const [date, setDate] = useState(() => {
    const d = searchParams.get('date');
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : today;
  });
  const [query, setQuery] = useState('');
  const [pendingChange, setPendingChange] = useState(null);
  const [historyLimit, setHistoryLimit] = useState(HISTORY_STEP);

  // Tanlangan sinf o‘chirilgan bo‘lsa — birinchi sinf olinadi
  const activeClassId = classes.some((c) => c.id === classId) ? classId : sortedClasses[0]?.id ?? '';
  const activeClass = classes.find((c) => c.id === activeClassId);
  const key = attendanceKey(activeClassId, date);
  const saved = attendance[key];

  const classStudents = useMemo(() => sortStudents(students.filter((s) => s.classId === activeClassId)), [students, activeClassId]);

  // Sinf yoki sana o‘zgarganda (yoki davomat saqlanganda) saqlangan belgilar qoralamaga yuklanadi.
  // Render vaqtida yangilanadi — ekranda bo‘sh holat bir lahzaga ham ko‘rinmaydi.
  const [draft, setDraft] = useState(() => (saved ? { ...saved.records } : {}));
  const [draftSource, setDraftSource] = useState({ key, saved });
  if (draftSource.key !== key || draftSource.saved !== saved) {
    setDraftSource({ key, saved });
    setDraft(saved ? { ...saved.records } : {});
  }

  const overallStats = useMemo(() => studentAttendanceStats(attendance), [attendance]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const s of classStudents) {
      if (draft[s.id] === 'present') present += 1;
      else if (draft[s.id] === 'absent') absent += 1;
    }
    return { present, absent, unmarked: classStudents.length - present - absent };
  }, [classStudents, draft]);

  const isDirty = classStudents.some((s) => (draft[s.id] ?? null) !== (saved?.records[s.id] ?? null));
  const rate = percent(counts.present, classStudents.length);

  const history = useMemo(
    () =>
      Object.values(attendance)
        .filter((r) => r.classId === activeClassId)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((r) => ({ date: r.date, savedAt: r.savedAt, ...summarizeRecord(r) })),
    [attendance, activeClassId],
  );
  const historyAverage = history.length ? history.reduce((sum, h) => sum + h.pct, 0) / history.length : null;

  const visibleStudents = classStudents.filter((s) => fullName(s).toLowerCase().includes(query.trim().toLowerCase()));

  /* Amallar */
  const mark = (studentId, status) => setDraft((prev) => ({ ...prev, [studentId]: status }));
  const markAll = (status) => setDraft(Object.fromEntries(classStudents.map((s) => [s.id, status])));
  const resetDraft = () => setDraft(saved ? { ...saved.records } : {});

  const applyChange = (change) => {
    if (change.classId !== undefined) {
      setClassId(change.classId);
      setHistoryLimit(HISTORY_STEP);
    }
    if (change.date !== undefined) setDate(change.date);
  };
  const requestChange = (change) => (isDirty ? setPendingChange(change) : applyChange(change));

  const handleSave = () => {
    if (classStudents.length === 0) return;
    if (counts.unmarked > 0) {
      toast.error(t('attendance.unmarkedError', { n: counts.unmarked }));
      return;
    }
    const records = Object.fromEntries(classStudents.map((s) => [s.id, draft[s.id]]));
    saveAttendance(activeClassId, date, records);
    toast.success(t('attendance.savedToast', { className: activeClass?.name ?? '', date: formatDate(date) }));
  };

  if (classes.length === 0) {
    return (
      <>
        <PageHeader title={t('attendance.title')} description={t('attendance.description')} />
        <Card>
          <EmptyState
            icon={School}
            title={t('classes.empty')}
            description={t('classes.emptyHint')}
            action={
              <Button icon={School} onClick={() => navigate('/sinflar')}>{t('classes.add')}</Button>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('attendance.title')} description={t('attendance.description')} />

      {/* Filtrlar */}
      <Card className="mb-6 p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1.3fr_auto] md:items-end">
          <Select id="att-class" label={t('common.class')} icon={School} value={activeClassId} onChange={(e) => requestChange({ classId: e.target.value })}>
            {sortedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {t('classes.className', { name: c.name })}
              </option>
            ))}
          </Select>
          <DateNavigator id="att-date" label={t('common.date')} value={date} max={today} min={schoolYear.start} onChange={(d) => requestChange({ date: d })} />
          <Button variant="secondary" icon={CalendarDays} onClick={() => requestChange({ date: today })} disabled={date === today}>
            {t('common.today')}
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-slate-700">{formatLongDate(date)}</span>
          {isSunday(date) && <Badge tone="orange">{t('attendance.dayOff')}</Badge>}
          {saved ? (
            <Badge tone="green" icon={Check}>
              {t('attendance.savedAt', { time: formatDateTime(saved.savedAt) })}
            </Badge>
          ) : (
            <Badge tone="slate" icon={Clock}>
              {t('attendance.notSavedYet')}
            </Badge>
          )}
          {isDirty && <Badge tone="orange">{t('common.unsavedChanges')}</Badge>}
        </div>
      </Card>

      {/* Ko‘rsatkichlar */}
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label={t('attendance.totalStudents')} value={classStudents.length} icon={Users} tone="blue" />
        <StatCard label={t('attendance.present')} value={counts.present} icon={UserCheck} tone="green" />
        <StatCard label={t('attendance.absent')} value={counts.absent} icon={UserX} tone="red" hint={counts.unmarked > 0 ? t('attendance.unmarkedCount', { n: counts.unmarked }) : undefined} />
        <StatCard label={t('attendance.rate')} value={formatPercent(rate)} icon={Percent} tone="orange">
          <ProgressBar value={rate} tone={attendanceTone(rate)} className="mt-4" />
        </StatCard>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* O‘quvchilar ro‘yxati */}
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('attendance.studentList')}
            subtitle={t('classes.className', { name: activeClass?.name ?? '' }) + ' · ' + t('attendance.studentsCount', { n: classStudents.length })}
            icon={CalendarCheck}
            iconTone="bg-emerald-50 text-emerald-600"
            action={
              <>
                <Button size="sm" variant="secondary" icon={CheckCheck} onClick={() => markAll('present')} disabled={classStudents.length === 0}>
                  {t('attendance.allPresent')}
                </Button>
                <Button size="sm" variant="ghost" icon={RotateCcw} onClick={resetDraft} disabled={!isDirty}>
                  {t('common.reset')}
                </Button>
              </>
            }
          />

          {classStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title={t('students.emptyInClass')}
              description={t('students.emptyInClassHint')}
              action={
                <Button icon={Users} onClick={() => navigate('/oquvchilar')}>{t('students.add')}</Button>
              }
            />
          ) : (
            <>
              <div className="border-b border-slate-100 px-5 py-3">
                <label className="relative block">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('students.searchPlaceholder')}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 focus:outline-none"
                  />
                </label>
              </div>
              <ul className="divide-y divide-slate-100">
                {visibleStudents.map((s) => {
                  const status = draft[s.id];
                  const overall = overallStats.get(s.id);
                  const overallPct = overall ? percent(overall.present, overall.total) : null;
                  const number = classStudents.indexOf(s) + 1;
                  return (
                    <li
                      key={s.id}
                      className={cn(
                        'flex flex-col gap-3 px-5 py-3 transition-colors sm:flex-row sm:items-center',
                        status === 'absent' ? 'bg-red-50/40' : 'hover:bg-slate-50',
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-6 shrink-0 text-right text-sm text-slate-400 tabular-nums">{number}</span>
                        <div className="relative">
                          <Avatar firstName={s.firstName} lastName={s.lastName} />
                          <span
                            className={cn(
                              'absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white transition-colors',
                              status === 'present' ? 'bg-emerald-500' : status === 'absent' ? 'bg-red-500' : 'bg-slate-300',
                            )}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">{fullName(s)}</p>
                          <p className="text-xs text-slate-500">
                            {t('attendance.overall')}: <span className="font-medium text-slate-600">{formatPercent(overallPct, 0)}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 pl-9 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => mark(s.id, 'present')}
                          aria-pressed={status === 'present'}
                          className={cn(
                            'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition-all sm:flex-none',
                            status === 'present'
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700',
                          )}
                        >
                          <Check className="h-4 w-4" />
                          {t('attendance.markPresent')}
                        </button>
                        <button
                          type="button"
                          onClick={() => mark(s.id, 'absent')}
                          aria-pressed={status === 'absent'}
                          className={cn(
                            'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition-all sm:flex-none',
                            status === 'absent'
                              ? 'border-red-600 bg-red-600 text-white shadow-sm shadow-red-600/25'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700',
                          )}
                        >
                          <X className="h-4 w-4" />
                          {t('attendance.markAbsent')}
                        </button>
                      </div>
                    </li>
                  );
                })}
                {visibleStudents.length === 0 && <li className="px-5 py-10 text-center text-sm text-slate-500">{t('common.nothingFound')}</li>}
              </ul>
              <div className="sticky bottom-0 flex flex-col gap-3 rounded-b-2xl border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  {counts.unmarked > 0 ? (
                    <span className="font-medium text-orange-600">{t('attendance.unmarkedCount', { n: counts.unmarked })}</span>
                  ) : isDirty ? (
                    t('attendance.readyToSave')
                  ) : (
                    t('attendance.upToDate')
                  )}
                </p>
                <Button icon={Save} onClick={handleSave} disabled={!isDirty || counts.unmarked > 0}>
                  {t('attendance.save')}
                </Button>
              </div>
            </>
          )}
        </Card>

        {/* Davomat tarixi */}
        <Card className="self-start">
          <CardHeader
            title={t('attendance.history')}
            subtitle={historyAverage != null ? t('attendance.historyHint', { n: history.length, pct: historyAverage.toFixed(1) }) : t('attendance.historyEmpty')}
            icon={History}
            iconTone="bg-violet-50 text-violet-600"
          />
          {history.length === 0 ? (
            <EmptyState icon={History} title={t('attendance.historyEmpty')} description={t('attendance.historyEmptyHint')} className="py-10" />
          ) : (
            <>
              <ul className="divide-y divide-slate-100">
                {history.slice(0, historyLimit).map((h) => (
                  <li key={h.date}>
                    <button
                      type="button"
                      onClick={() => requestChange({ date: h.date })}
                      className={cn(
                        'flex w-full items-center gap-3 px-5 py-3 text-left transition',
                        h.date === date ? 'bg-blue-50/70' : 'hover:bg-slate-50',
                      )}
                    >
                      <span
                        className={cn(
                          'grid h-10 w-10 shrink-0 place-items-center rounded-xl text-center text-xs leading-tight font-bold',
                          h.date === date ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {formatNumericDate(h.date).slice(0, 5)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-slate-800">{weekday(h.date)}</span>
                          <span className="text-sm font-semibold text-slate-800 tabular-nums">{h.pct.toFixed(0)}%</span>
                        </span>
                        <ProgressBar value={h.pct} tone={attendanceTone(h.pct)} className="mt-1.5" height="h-1.5" />
                        <span className="mt-1 block text-xs text-slate-500">
                          {t('attendance.historyRow', { present: h.present, absent: h.absent })}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {history.length > historyLimit && (
                <div className="border-t border-slate-100 p-3">
                  <Button variant="ghost" className="w-full" onClick={() => setHistoryLimit((n) => n + HISTORY_STEP)}>
                    {t('common.showMore', { n: Math.min(HISTORY_STEP, history.length - historyLimit) })}
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={pendingChange !== null}
        onClose={() => setPendingChange(null)}
        onConfirm={() => applyChange(pendingChange)}
        title={t('attendance.unsavedTitle')}
        message={t('attendance.unsavedMessage')}
        confirmText={t('attendance.discardAndContinue')}
        variant="warning"
      />
    </>
  );
}
