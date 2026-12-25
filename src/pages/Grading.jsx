import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, CalendarDays, CircleAlert, Lock, PenLine, RotateCcw, Save, School, Search, Star, Trophy, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { SUBJECTS } from '../data/constants';
import { getQuarter, getSchoolYear, isInSchoolYear, toISODate } from '../utils/date';
import { average, GRADE_LEVELS, GRADE_VALUES, gradeLevel, LEVEL_STYLES } from '../utils/grades';
import { cn, fullName, sortClasses, sortStudents } from '../utils/helpers';
import PageHeader from '../components/ui/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import { Select } from '../components/ui/Field';
import DateNavigator from '../components/ui/DateNavigator';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import GradeChip, { AverageBadge } from '../components/ui/GradeChip';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const MAX_CHIPS = 12;

/** Baho tugmalari. Saqlangan baho qulflanadi. Jadvalda ham, kartada ham ishlatiladi. */
function GradeButtons({ saved, selected, onSelect, className }) {
  const { t } = useI18n();
  const locked = Boolean(saved);
  const value = locked ? saved.value : selected;
  return (
    <div className={className} title={locked ? t('grading.locked') : undefined}>
      {GRADE_VALUES.map((v) => {
        const active = value === v;
        const level = gradeLevel(v);
        const style = LEVEL_STYLES[level];
        return (
          <button
            key={v}
            type="button"
            onClick={() => onSelect(v)}
            disabled={locked}
            aria-pressed={active}
            title={locked ? t('grading.locked') : active ? t('grading.clickToCancel') : t(`grades.labels.${level}`)}
            className={cn(
              'grid h-10 place-items-center rounded-lg border text-sm font-bold tabular-nums transition-all duration-150 xl:h-8 xl:w-8',
              !locked && 'active:scale-95',
              active && cn(style.solid, 'border-transparent', !locked && 'shadow-md'),
              !active && (locked ? 'border-slate-100 bg-slate-50 text-slate-300' : cn('border-slate-200 bg-white text-slate-500', style.hover)),
            )}
          >
            {v}
          </button>
        );
      })}
    </div>
  );
}

function LockIcon() {
  const { t } = useI18n();
  return <Lock className="h-4 w-4 shrink-0 text-slate-400" role="img" aria-label={t('grading.locked')} />;
}

/** Chorakdagi saqlangan baholar qatori. */
function GradeHistory({ list, date }) {
  const { t, formatDate } = useI18n();
  const hidden = Math.max(0, list.length - MAX_CHIPS);
  if (list.length === 0) return <span className="text-xs text-slate-400">{t('grading.noGradesYet')}</span>;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {hidden > 0 && <span className="mr-1 text-xs font-medium text-slate-400">+{hidden}</span>}
      {list.slice(-MAX_CHIPS).map((g) => (
        <GradeChip key={g.id} value={g.value} size="xs" title={formatDate(g.date)} className={cn(g.date === date && 'ring-2 ring-slate-900/70 ring-offset-1')} />
      ))}
    </div>
  );
}

export default function Grading() {
  const { classes, students, grades, profile, saveGrades, gradeDraft } = useData();
  const { t, formatDate, formatLongDate, subjectName, quarterName } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const today = toISODate();
  const schoolYear = getSchoolYear();
  const sortedClasses = useMemo(() => sortClasses(classes), [classes]);

  // Saqlanmagan baholar bilan boshqa sahifaga o‘tilgan bo‘lsa, o‘sha joydan davom etadi;
  // aks holda «Chorak baholari»dan kelgan sinf, fan va sana ochiladi
  const [initial] = useState(() => gradeDraft.current ?? location.state?.grading ?? null);
  const [classId, setClassId] = useState(initial?.classId ?? '');
  const [subject, setSubject] = useState(() => initial?.subject ?? (SUBJECTS.includes(profile.subject) ? profile.subject : SUBJECTS[0]));
  const [date, setDate] = useState(initial?.date ?? today);
  const [draft, setDraft] = useState(initial?.values ?? {}); // { [o‘quvchi id]: baho }
  const [query, setQuery] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [pendingChange, setPendingChange] = useState(null);

  const activeClassId = classes.some((c) => c.id === classId) ? classId : sortedClasses[0]?.id ?? '';
  const activeClass = classes.find((c) => c.id === activeClassId);
  const quarter = getQuarter(date);

  const classStudents = useMemo(() => sortStudents(students.filter((s) => s.classId === activeClassId)), [students, activeClassId]);

  /* Har bir o‘quvchining shu chorakdagi baholari */
  const rows = useMemo(() => {
    const ids = new Set(classStudents.map((s) => s.id));
    const byStudent = new Map();
    for (const g of grades) {
      if (!ids.has(g.studentId) || g.subject !== subject || !isInSchoolYear(g.date, schoolYear) || getQuarter(g.date) !== quarter) continue;
      if (!byStudent.has(g.studentId)) byStudent.set(g.studentId, []);
      byStudent.get(g.studentId).push(g);
    }
    return classStudents.map((s, index) => {
      const list = (byStudent.get(s.id) || []).sort((a, b) => a.date.localeCompare(b.date));
      return {
        student: s,
        number: index + 1,
        list,
        avg: average(list.map((g) => g.value)),
        current: list.find((g) => g.date === date) || null,
      };
    });
  }, [classStudents, grades, subject, quarter, date, schoolYear.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const classAverage = average(rows.flatMap((r) => r.list.map((g) => g.value)));
  const gradedToday = rows.filter((r) => r.current).length;
  const excellent = rows.filter((r) => gradeLevel(r.avg) === 'excellent').length;
  const weak = rows.filter((r) => gradeLevel(r.avg) === 'poor').length;

  const visibleRows = rows.filter((r) => fullName(r.student).toLowerCase().includes(query.trim().toLowerCase()));

  /* Belgilangan, lekin hali saqlanmagan baholar */
  const unsaved = rows.filter((r) => !r.current && draft[r.student.id]);
  const hasUnsaved = unsaved.length > 0;

  useEffect(() => {
    gradeDraft.current = hasUnsaved ? { classId: activeClassId, subject, date, values: draft } : null;
    if (!hasUnsaved) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [gradeDraft, hasUnsaved, activeClassId, subject, date, draft]);

  const selectGrade = (row, value) => {
    const { id } = row.student;
    setDraft((prev) => ({ ...prev, [id]: prev[id] === value ? undefined : value }));
  };

  const applyChange = (change) => {
    if (change.classId !== undefined) setClassId(change.classId);
    if (change.subject !== undefined) setSubject(change.subject);
    if (change.date !== undefined) setDate(change.date);
    setDraft({});
  };
  const requestChange = (change) => (hasUnsaved ? setPendingChange(change) : applyChange(change));

  const handleSave = () => {
    const n = saveGrades({ subject, date, values: Object.fromEntries(unsaved.map((r) => [r.student.id, draft[r.student.id]])) });
    setDraft({});
    if (n > 0) toast.success(t('grading.savedToast', { n }));
  };

  if (classes.length === 0) {
    return (
      <>
        <PageHeader title={t('grading.title')} description={t('grading.description')} />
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
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('grading.title')} description={t('grading.description')} />

      {/* Filtrlar */}
      <Card className="mb-6 p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Select id="grade-class" label={t('common.class')} icon={School} value={activeClassId} onChange={(e) => requestChange({ classId: e.target.value })}>
            {sortedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {t('classes.className', { name: c.name })}
              </option>
            ))}
          </Select>
          <Select id="grade-subject" label={t('common.subject')} icon={BookOpen} value={subject} onChange={(e) => requestChange({ subject: e.target.value })}>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {subjectName(s)}
              </option>
            ))}
          </Select>
          <DateNavigator id="grade-date" label={t('grading.lessonDate')} value={date} min={schoolYear.start} max={today} onChange={(d) => requestChange({ date: d })} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-slate-700">{formatLongDate(date)}</span>
          <Badge tone="blue" icon={CalendarDays}>
            {quarterName(quarter)}
          </Badge>
          <Badge tone="slate" icon={Lock}>
            {t('grading.lockHint')}
          </Badge>
          {hasUnsaved && <Badge tone="orange">{t('common.unsavedChanges')}</Badge>}
        </div>
      </Card>

      {/* Ko‘rsatkichlar */}
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label={t('grading.classAverage')} value={classAverage == null ? '—' : classAverage.toFixed(2)} icon={Star} tone="orange" hint={`${subjectName(subject)} · ${quarterName(quarter)}`} />
        <StatCard label={t('grading.gradedOnDate')} value={`${gradedToday}/${classStudents.length}`} icon={PenLine} tone="blue" hint={formatDate(date)} />
        <StatCard label={t('grading.excellent')} value={excellent} icon={Trophy} tone="green" hint={t('grading.excellentHint')} />
        <StatCard label={t('grading.weak')} value={weak} icon={CircleAlert} tone="red" hint={t('grading.weakHint')} />
      </div>

      {/* Jurnal jadvali */}
      <Card>
        <CardHeader
          title={t('grading.journal', { className: activeClass?.name ?? '', subject: subjectName(subject) })}
          subtitle={t('grading.journalHint')}
          icon={PenLine}
          action={
            <label className="relative block w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('students.searchPlaceholder')}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 focus:outline-none"
              />
            </label>
          }
        />

        {classStudents.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('students.emptyInClass')}
            description={t('students.emptyInClassHint')}
            action={
              <Button icon={Users} onClick={() => navigate('/oquvchilar')}>
                {t('students.add')}
              </Button>
            }
          />
        ) : (
          <>
          {/* Telefon va planshet: kartalar */}
          <ul className="divide-y divide-slate-100 xl:hidden">
            {visibleRows.map((row) => (
              <li key={row.student.id} className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar firstName={row.student.firstName} lastName={row.student.lastName} size="sm" />
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                    {row.number}. {fullName(row.student)}
                  </span>
                  {row.current && <LockIcon />}
                  <AverageBadge value={row.avg} level={gradeLevel(row.avg)} />
                </div>
                <div className="mt-2.5">
                  <GradeHistory list={row.list} date={date} />
                </div>
                <GradeButtons saved={row.current} selected={draft[row.student.id]} onSelect={(v) => selectGrade(row, v)} className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10" />
              </li>
            ))}
            {visibleRows.length === 0 && <li className="px-5 py-10 text-center text-sm text-slate-500">{t('common.nothingFound')}</li>}
          </ul>

          {/* Kompyuter: jadval */}
          <div className="scrollbar-thin hidden overflow-x-auto xl:block">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="w-12 px-5 py-3">№</th>
                  <th className="px-3 py-3">{t('common.student')}</th>
                  <th className="px-3 py-3">{t('grading.quarterGrades', { quarter: quarterName(quarter) })}</th>
                  <th className="px-3 py-3 text-center">{t('common.average')}</th>
                  <th className="px-5 py-3 text-right">{t('grading.gradeFor', { date: formatDate(date) })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((row) => (
                  <tr key={row.student.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-5 py-3 text-slate-400 tabular-nums">{row.number}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar firstName={row.student.firstName} lastName={row.student.lastName} size="sm" />
                        <span className="font-medium whitespace-nowrap text-slate-800">{fullName(row.student)}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <GradeHistory list={row.list} date={date} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <AverageBadge value={row.avg} level={gradeLevel(row.avg)} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <GradeButtons saved={row.current} selected={draft[row.student.id]} onSelect={(v) => selectGrade(row, v)} className="flex gap-1" />
                        <span className="w-4">{row.current && <LockIcon />}</span>
                      </div>
                    </td>
                  </tr>
                ))}
                {visibleRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                      {t('common.nothingFound')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="sticky bottom-0 z-10 flex flex-col gap-3 border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <p className={cn('text-sm', hasUnsaved ? 'font-medium text-orange-600' : 'text-slate-500')}>
              {hasUnsaved ? t('grading.unsavedCount', { n: unsaved.length }) : t('grading.nothingSelected')}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" icon={RotateCcw} onClick={() => setDraft({})} disabled={!hasUnsaved}>
                {t('common.reset')}
              </Button>
              <Button icon={Save} className="flex-1 sm:flex-none" onClick={() => setConfirming(true)} disabled={!hasUnsaved}>
                {t('grading.save')}
              </Button>
            </div>
          </div>
          </>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          {GRADE_LEVELS.map(({ id, range }) => (
            <span key={id} className="inline-flex items-center gap-1.5">
              <GradeChip value={range} level={id} size="xs" /> {t(`grades.labels.${id}`)}
            </span>
          ))}
          <span className="ml-auto">{t('grading.legendHint')}</span>
        </div>
      </Card>

      {/* Saqlangandan keyin tuzatib bo‘lmaydi, shuning uchun ro‘yxat oldin ko‘rsatiladi */}
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={handleSave}
        title={t('grading.confirmTitle', { n: unsaved.length })}
        message={
          <>
            <p>{t('grading.confirmMessage')}</p>
            <p className="mt-3 text-xs font-medium text-slate-500">
              {t('classes.className', { name: activeClass?.name ?? '' })} · {subjectName(subject)} · {formatDate(date)}
            </p>
            <ul className="scrollbar-thin mt-2 max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 px-3">
              {unsaved.map((r) => (
                <li key={r.student.id} className="flex items-center justify-between gap-3 py-2 text-slate-800">
                  <span className="min-w-0 truncate">{fullName(r.student)}</span>
                  <GradeChip value={draft[r.student.id]} size="sm" />
                </li>
              ))}
            </ul>
          </>
        }
        confirmText={t('common.save')}
        variant="primary"
      />
      <ConfirmDialog
        open={pendingChange !== null}
        onClose={() => setPendingChange(null)}
        onConfirm={() => applyChange(pendingChange)}
        title={t('grading.unsavedTitle')}
        message={t('grading.unsavedMessage', { n: unsaved.length })}
        confirmText={t('attendance.discardAndContinue')}
        variant="warning"
      />
    </>
  );
}
