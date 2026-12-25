import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpen, ChartColumn, GraduationCap, Hash, Layers, PenLine, Printer, School, Star, Trophy, UserRound, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { QUARTERS, SUBJECTS } from '../data/constants';
import { getQuarter, getSchoolYear, isInSchoolYear, quarterRange, toISODate } from '../utils/date';
import { average, countByLevel, GRADE_LEVELS, gradeLevel, roundGrade } from '../utils/grades';
import { cn, fullName, sortClasses, sortStudents } from '../utils/helpers';
import PageHeader from '../components/ui/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';
import { Select } from '../components/ui/Field';
import Avatar from '../components/ui/Avatar';
import GradeChip, { AverageBadge } from '../components/ui/GradeChip';
import EmptyState from '../components/ui/EmptyState';

/** Baholar ro‘yxatidan chorak natijasi: o‘rtacha va yaxlitlangan baho. */
function summarize(list) {
  const avg = average(list.map((g) => g.value));
  return { list, avg, grade: roundGrade(avg) };
}

/** Choraklik baholardan yillik baho. */
function yearly(quarterGrades) {
  const available = quarterGrades.filter((g) => g != null);
  return roundGrade(average(available));
}

function GradeChips({ list, formatDate }) {
  if (list.length === 0) return <span className="text-xs text-slate-400">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {list.map((g) => (
        <GradeChip key={g.id} value={g.value} size="xs" title={formatDate(g.date)} />
      ))}
    </div>
  );
}

export default function QuarterGrades() {
  const { classes, students, grades, profile } = useData();
  const { t, formatDate, subjectName, quarterName } = useI18n();
  const navigate = useNavigate();
  const today = toISODate();
  const schoolYear = getSchoolYear();
  const sortedClasses = useMemo(() => sortClasses(classes), [classes]);

  const [tab, setTab] = useState(() => getQuarter(today));
  const [mode, setMode] = useState('class');
  const [classId, setClassId] = useState('');
  const [subject, setSubject] = useState(() => (SUBJECTS.includes(profile.subject) ? profile.subject : SUBJECTS[0]));
  const [studentId, setStudentId] = useState('');

  const activeClassId = classes.some((c) => c.id === classId) ? classId : sortedClasses[0]?.id ?? '';
  const activeClass = classes.find((c) => c.id === activeClassId);
  const classStudents = useMemo(() => sortStudents(students.filter((s) => s.classId === activeClassId)), [students, activeClassId]);
  const activeStudentId = classStudents.some((s) => s.id === studentId) ? studentId : classStudents[0]?.id ?? '';
  const activeStudent = classStudents.find((s) => s.id === activeStudentId);
  const isFinal = tab === 'final';

  /* Indeks: "studentId|subject" → { 1: [...], 2: [...], 3: [...], 4: [...] } */
  const index = useMemo(() => {
    const ids = new Set(classStudents.map((s) => s.id));
    const map = new Map();
    for (const g of grades) {
      if (!ids.has(g.studentId) || !isInSchoolYear(g.date, schoolYear)) continue;
      const key = `${g.studentId}|${g.subject}`;
      if (!map.has(key)) map.set(key, { 1: [], 2: [], 3: [], 4: [] });
      map.get(key)[getQuarter(g.date)].push(g);
    }
    for (const entry of map.values()) for (const q of QUARTERS) entry[q].sort((a, b) => a.date.localeCompare(b.date));
    return map;
  }, [grades, classStudents, schoolYear.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const cell = (sid, subj) => index.get(`${sid}|${subj}`) || { 1: [], 2: [], 3: [], 4: [] };

  /* Qatorlar: sinf rejimida — o‘quvchilar, o‘quvchi rejimida — fanlar */
  const rows = useMemo(() => {
    const build = (entry) => {
      const quarters = Object.fromEntries(QUARTERS.map((q) => [q, summarize(entry[q])]));
      const year = yearly(QUARTERS.map((q) => quarters[q].grade));
      return { quarters, year };
    };
    if (mode === 'class') {
      return classStudents.map((s, i) => ({ id: s.id, number: i + 1, student: s, ...build(cell(s.id, subject)) }));
    }
    if (!activeStudent) return [];
    return SUBJECTS.map((subj, i) => ({ id: subj, number: i + 1, subject: subj, ...build(cell(activeStudent.id, subj)) }));
  }, [mode, classStudents, subject, activeStudent, index]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Natijaviy baho (chorak yoki yillik) bo‘yicha taqsimot */
  const resultOf = (row) => (isFinal ? row.year : row.quarters[tab].grade);
  const results = rows.map(resultOf).filter((g) => g != null);
  const distribution = countByLevel(results);
  const resultAverage = average(results);
  const gradeCount = isFinal
    ? rows.reduce((sum, r) => sum + QUARTERS.reduce((s, q) => s + r.quarters[q].list.length, 0), 0)
    : rows.reduce((sum, r) => sum + r.quarters[tab].list.length, 0);

  const bestSubject = useMemo(() => {
    if (mode !== 'student') return null;
    const scored = rows
      .map((r) => ({ subject: r.subject, avg: isFinal ? average(QUARTERS.flatMap((q) => r.quarters[q].list.map((g) => g.value))) : r.quarters[tab].avg }))
      .filter((r) => r.avg != null)
      .sort((a, b) => b.avg - a.avg);
    return scored[0] || null;
  }, [mode, rows, tab, isFinal]);

  const tabItems = [
    ...QUARTERS.map((q) => ({ value: q, label: quarterName(q) })),
    { value: 'final', label: t('quarters.final'), icon: Award },
  ];

  if (classes.length === 0) {
    return (
      <>
        <PageHeader title={t('quarters.title')} description={t('quarters.description')} />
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

  // Baholar «Baholash» sahifasida qo‘yiladi: chorak hali boshlanmagan bo‘lmasa, o‘sha chorakning sanasi bilan ochiladi
  const range = isFinal ? null : quarterRange(tab, schoolYear);
  const gradeDate = range && range.start <= today ? (range.end < today ? range.end : today) : null;
  const openGrading = () => navigate('/baholash', { state: { grading: { classId: activeClassId, subject, date: gradeDate } } });

  const headerCell = 'px-3 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase';
  const scopeLabel = isFinal ? t('quarters.final') : quarterName(tab);
  const titleText =
    mode === 'class'
      ? t('quarters.classJournal', { className: activeClass?.name ?? '', subject: subjectName(subject) })
      : t('quarters.studentDiary', { student: fullName(activeStudent) });

  return (
    <>
      <PageHeader
        title={t('quarters.title')}
        description={`${t('quarters.description')} ${t('common.schoolYear', { start: schoolYear.startYear, end: schoolYear.endYear })}.`}
        actions={
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            {t('common.print')}
          </Button>
        }
      />

      {/* Rejim va filtrlar */}
      <Card className="mb-6 p-5 print:hidden">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={tab} onChange={setTab} items={tabItems} />
          <Tabs
            value={mode}
            onChange={setMode}
            items={[
              { value: 'class', label: t('quarters.modeClass'), icon: Users },
              { value: 'student', label: t('quarters.modeStudent'), icon: UserRound },
            ]}
          />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Select id="q-class" label={t('common.class')} icon={School} value={activeClassId} onChange={(e) => setClassId(e.target.value)}>
            {sortedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {t('classes.className', { name: c.name })}
              </option>
            ))}
          </Select>
          {mode === 'class' ? (
            <Select id="q-subject" label={t('common.subject')} icon={BookOpen} value={subject} onChange={(e) => setSubject(e.target.value)}>
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {subjectName(s)}
                </option>
              ))}
            </Select>
          ) : (
            <Select id="q-student" label={t('common.student')} icon={UserRound} value={activeStudentId} onChange={(e) => setStudentId(e.target.value)} disabled={classStudents.length === 0}>
              {classStudents.length === 0 && <option value="">—</option>}
              {classStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {fullName(s)}
                </option>
              ))}
            </Select>
          )}
        </div>
      </Card>

      {/* Ko‘rsatkichlar */}
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4 print:hidden">
        <StatCard
          label={mode === 'class' ? t('quarters.classAverage') : t('quarters.studentAverage')}
          value={resultAverage == null ? '—' : resultAverage.toFixed(2)}
          icon={Star}
          tone="orange"
          hint={scopeLabel}
        />
        <StatCard label={t('quarters.gradesCount')} value={gradeCount} icon={Hash} tone="blue" hint={scopeLabel} />
        {mode === 'class' ? (
          <>
            <StatCard label={t('quarters.excellentCount')} value={distribution.excellent} icon={Trophy} tone="green" hint={t('quarters.withGrade', { n: GRADE_LEVELS[0].range })} />
            <StatCard label={t('quarters.goodCount')} value={distribution.good} icon={Award} tone="violet" hint={t('quarters.withGrade', { n: GRADE_LEVELS[1].range })} />
          </>
        ) : (
          <>
            <StatCard
              label={t('quarters.bestSubject')}
              value={bestSubject ? subjectName(bestSubject.subject) : '—'}
              icon={Trophy}
              tone="green"
              hint={bestSubject ? `${t('common.average')}: ${bestSubject.avg.toFixed(2)}` : undefined}
              valueClassName="text-xl py-1"
            />
            <StatCard label={t('quarters.subjectsGraded')} value={`${results.length}/${SUBJECTS.length}`} icon={Layers} tone="violet" hint={scopeLabel} />
          </>
        )}
      </div>

      {/* Jadval */}
      <Card>
        <CardHeader
          title={titleText}
          subtitle={isFinal ? t('quarters.finalHint') : `${quarterName(tab)} · ${t(`quarters.months.${tab}`)} · ${t('quarters.quarterHint')}`}
          icon={isFinal ? GraduationCap : ChartColumn}
          action={
            mode === 'class' &&
            gradeDate &&
            classStudents.length > 0 && (
              <Button size="sm" icon={PenLine} onClick={openGrading} className="print:hidden">
                {t('quarters.giveGrades')}
              </Button>
            )
          }
        />

        {rows.length === 0 ? (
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
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                  <th className={cn(headerCell, 'w-12 pl-5')}>№</th>
                  <th className={headerCell}>{mode === 'class' ? t('common.student') : t('common.subject')}</th>
                  {isFinal ? (
                    <>
                      {QUARTERS.map((q) => (
                        <th key={q} className={cn(headerCell, 'text-center')}>
                          {t('quarters.shortName', { n: q })}
                        </th>
                      ))}
                      <th className={cn(headerCell, 'pr-5 text-center')}>{t('quarters.yearly')}</th>
                    </>
                  ) : (
                    <>
                      <th className={headerCell}>{t('quarters.grades')}</th>
                      <th className={cn(headerCell, 'text-center')}>{t('quarters.count')}</th>
                      <th className={cn(headerCell, 'text-center')}>{t('common.average')}</th>
                      <th className={cn(headerCell, 'pr-5 text-center')}>{t('quarters.quarterGrade')}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const q = isFinal ? null : row.quarters[tab];
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="py-3 pr-3 pl-5 text-slate-400 tabular-nums">{row.number}</td>
                      <td className="px-3 py-3">
                        {mode === 'class' ? (
                          <div className="flex items-center gap-3">
                            <Avatar firstName={row.student.firstName} lastName={row.student.lastName} size="sm" />
                            <span className="font-medium whitespace-nowrap text-slate-800">{fullName(row.student)}</span>
                          </div>
                        ) : (
                          <span className="font-semibold whitespace-nowrap text-slate-800">{subjectName(row.subject)}</span>
                        )}
                      </td>
                      {isFinal ? (
                        <>
                          {QUARTERS.map((qq) => (
                            <td key={qq} className="px-3 py-3 text-center">
                              {row.quarters[qq].grade ? (
                                <GradeChip value={row.quarters[qq].grade} size="sm" title={`${t('common.average')}: ${row.quarters[qq].avg.toFixed(2)}`} />
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          ))}
                          <td className="py-3 pr-5 pl-3 text-center">
                            {row.year ? <GradeChip value={row.year} size="md" /> : <span className="text-slate-300">—</span>}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-3">
                            <GradeChips list={q.list} formatDate={formatDate} />
                          </td>
                          <td className="px-3 py-3 text-center text-slate-600 tabular-nums">{q.list.length}</td>
                          <td className="px-3 py-3 text-center">
                            <AverageBadge value={q.avg} level={gradeLevel(q.avg)} />
                          </td>
                          <td className="py-3 pr-5 pl-3 text-center">
                            {q.grade ? <GradeChip value={q.grade} size="md" /> : <span className="text-slate-300">—</span>}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Taqsimot */}
        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">{t('quarters.distribution')}</span>
            {GRADE_LEVELS.map(({ id, range }) => (
              <span key={id} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 py-1 pr-2.5 pl-1 text-sm">
                <GradeChip value={range} level={id} size="xs" />
                <span className="font-semibold text-slate-700 tabular-nums">{distribution[id]}</span>
              </span>
            ))}
          </div>
          <p className="text-xs text-slate-500">{t('quarters.rule')}</p>
        </div>
      </Card>
    </>
  );
}
