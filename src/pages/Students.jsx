import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Eye, Filter, Pencil, Plus, School, Search, Trash2, Users, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { getSchoolYear, isInSchoolYear } from '../utils/date';
import { gradeLevel } from '../utils/grades';
import { compareText, fullName, formatPercent, percent, sortClasses } from '../utils/helpers';
import { studentAttendanceStats, studentAverages } from '../utils/stats';
import PageHeader from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Select } from '../components/ui/Field';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import { AverageBadge } from '../components/ui/GradeChip';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Pagination from '../components/ui/Pagination';
import ProgressBar, { attendanceTone } from '../components/ui/ProgressBar';
import StudentFormModal from '../components/modals/StudentFormModal';
import StudentDetailModal from '../components/modals/StudentDetailModal';

const PAGE_SIZE = 10;

export default function Students() {
  const { classes, students, grades, attendance, classMap, deleteStudent } = useData();
  const { t } = useI18n();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // { student?, key }
  const [viewing, setViewing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const schoolYear = getSchoolYear();

  // Qidiruv va sinf filtri URL da saqlanadi (yuqori paneldagi qidiruv ham shu yerga olib keladi)
  const query = searchParams.get('q') ?? '';
  const classFilter = classes.some((c) => c.id === searchParams.get('class')) ? searchParams.get('class') : 'all';

  const updateParams = (next) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)));
    setSearchParams(params, { replace: true });
    setPage(1);
  };

  const averages = useMemo(() => studentAverages(grades.filter((g) => isInSchoolYear(g.date, schoolYear))), [grades, schoolYear.start]); // eslint-disable-line react-hooks/exhaustive-deps
  const attendanceStats = useMemo(() => studentAttendanceStats(attendance), [attendance]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = students
      .filter((s) => classFilter === 'all' || s.classId === classFilter)
      .filter((s) => !q || fullName(s).toLowerCase().includes(q) || `${s.firstName} ${s.lastName}`.toLowerCase().includes(q))
      .map((s) => {
        const att = attendanceStats.get(s.id);
        return {
          student: s,
          className: classMap.get(s.classId)?.name ?? '—',
          avg: averages.get(s.id)?.avg ?? null,
          attendance: att ? percent(att.present, att.total) : null,
        };
      });
    const byName = (a, b) => compareText(a.student.lastName, b.student.lastName) || compareText(a.student.firstName, b.student.firstName);
    const sorters = {
      name: byName,
      class: (a, b) => {
        const order = sortClasses(classes).map((c) => c.id);
        return order.indexOf(a.student.classId) - order.indexOf(b.student.classId) || byName(a, b);
      },
      avg: (a, b) => (b.avg ?? -1) - (a.avg ?? -1) || byName(a, b),
      attendance: (a, b) => (b.attendance ?? -1) - (a.attendance ?? -1) || byName(a, b),
    };
    return list.sort(sorters[sort]);
  }, [students, classes, classMap, classFilter, query, sort, averages, attendanceStats]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openAdd = () => setForm({ student: null, key: Date.now() });
  const openEdit = (student) => setForm({ student, key: Date.now() });

  return (
    <>
      <PageHeader
        title={t('students.title')}
        description={t('students.description', { n: students.length })}
        actions={
          <Button icon={Plus} onClick={openAdd}>
            {t('students.add')}
          </Button>
        }
      />

      {/* Asboblar paneli */}
      <Card className="mb-6 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_200px_220px]">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => updateParams({ q: e.target.value })}
              placeholder={t('students.searchPlaceholder')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-10 text-sm transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 focus:outline-none"
              autoFocus={Boolean(query)}
            />
            {query && (
              <button
                type="button"
                onClick={() => updateParams({ q: '' })}
                className="absolute top-1/2 right-2.5 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-200 hover:text-slate-600"
                aria-label={t('common.clear')}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
          <Select id="st-filter" icon={Filter} value={classFilter} onChange={(e) => updateParams({ class: e.target.value === 'all' ? '' : e.target.value })}>
            <option value="all">{t('students.allClasses')}</option>
            {sortClasses(classes).map((c) => (
              <option key={c.id} value={c.id}>
                {t('classes.className', { name: c.name })}
              </option>
            ))}
          </Select>
          <Select id="st-sort" icon={ArrowUpDown} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">{t('students.sort.name')}</option>
            <option value="class">{t('students.sort.class')}</option>
            <option value="avg">{t('students.sort.avg')}</option>
            <option value="attendance">{t('students.sort.attendance')}</option>
          </Select>
        </div>
        {(query || classFilter !== 'all') && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>{t('students.found', { n: rows.length })}</span>
            <button type="button" onClick={() => updateParams({ q: '', class: '' })} className="font-semibold text-blue-600 hover:text-blue-700">
              {t('common.resetFilters')}
            </button>
          </div>
        )}
      </Card>

      <Card>
        {students.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('students.empty')}
            description={t('students.emptyHint')}
            action={
              <Button icon={Plus} onClick={openAdd}>
                {t('students.add')}
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState icon={Search} title={t('common.nothingFound')} description={t('common.tryAnotherQuery')} />
        ) : (
          <>
            <div className="scrollbar-thin overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    <th className="w-12 px-5 py-3">№</th>
                    <th className="px-3 py-3">{t('common.student')}</th>
                    <th className="px-3 py-3">{t('common.class')}</th>
                    <th className="hidden px-3 py-3 lg:table-cell">{t('students.parentPhone')}</th>
                    <th className="px-3 py-3 text-center">{t('common.average')}</th>
                    <th className="w-36 px-3 py-3">{t('attendance.short')}</th>
                    <th className="px-5 py-3 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((row, i) => {
                    const s = row.student;
                    return (
                      <tr key={s.id} className="group transition-colors hover:bg-slate-50/80">
                        <td className="px-5 py-3 text-slate-400 tabular-nums">{(currentPage - 1) * PAGE_SIZE + i + 1}</td>
                        <td className="px-3 py-3">
                          <button type="button" onClick={() => setViewing(s)} className="flex items-center gap-3 text-left">
                            <Avatar firstName={s.firstName} lastName={s.lastName} size="sm" />
                            <span>
                              <span className="block font-medium whitespace-nowrap text-slate-800 transition group-hover:text-blue-700">{fullName(s)}</span>
                              <span className="block text-xs text-slate-400">{t(`genders.${s.gender || 'male'}`)}</span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone="blue" icon={School}>
                            {row.className}
                          </Badge>
                        </td>
                        <td className="hidden px-3 py-3 whitespace-nowrap text-slate-600 tabular-nums lg:table-cell">{s.parentPhone || '—'}</td>
                        <td className="px-3 py-3 text-center">
                          <AverageBadge value={row.avg} level={gradeLevel(row.avg)} />
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <ProgressBar value={row.attendance} tone={attendanceTone(row.attendance)} height="h-1.5" />
                            <span className="w-10 shrink-0 text-right text-xs font-semibold text-slate-600 tabular-nums">{formatPercent(row.attendance, 0)}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            <button type="button" onClick={() => setViewing(s)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label={t('common.view')} title={t('common.view')}>
                              <Eye className="h-4 w-4" />
                            </button>
                            <button type="button" onClick={() => openEdit(s)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-blue-50 hover:text-blue-600" aria-label={t('common.edit')} title={t('common.edit')}>
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button type="button" onClick={() => setToDelete(s)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label={t('common.delete')} title={t('common.delete')}>
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} totalItems={rows.length} pageSize={PAGE_SIZE} />
          </>
        )}
      </Card>

      {form && (
        <StudentFormModal
          key={form.key}
          student={form.student}
          defaultClassId={classFilter !== 'all' ? classFilter : undefined}
          onClose={() => setForm(null)}
        />
      )}

      {viewing && (
        <StudentDetailModal
          student={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => {
            const s = viewing;
            setViewing(null);
            openEdit(students.find((x) => x.id === s.id) || s);
          }}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          deleteStudent(toDelete.id);
          toast.success(t('students.deletedToast', { name: fullName(toDelete) }));
        }}
        title={t('students.deleteTitle')}
        message={
          <span>
            <b className="text-slate-800">{fullName(toDelete)}</b> {t('students.deleteMessage')}
          </span>
        }
      />
    </>
  );
}

