import { useMemo } from 'react';
import { CalendarCheck, Pencil, Phone, School, Star, UserRound } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { SUBJECTS } from '../../data/constants';
import { formatNumericDate, getQuarter, getSchoolYear, isInSchoolYear, toISODate } from '../../utils/date';
import { average, gradeLevel } from '../../utils/grades';
import { cn, formatPercent, fullName, percent } from '../../utils/helpers';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import GradeChip, { AverageBadge } from '../ui/GradeChip';

/** O‘quvchi haqida qisqa ma’lumot: fanlar bo‘yicha o‘rtacha baholar va so‘nggi davomat. */
export default function StudentDetailModal({ student, onClose, onEdit }) {
  const { grades, attendance, classMap } = useData();
  const { t, formatDate, subjectName, quarterName } = useI18n();
  const schoolYear = getSchoolYear();
  const quarter = getQuarter(toISODate());

  const data = useMemo(() => {
    const own = grades.filter((g) => g.studentId === student.id && isInSchoolYear(g.date, schoolYear));
    const subjects = SUBJECTS.map((id) => {
      const list = own.filter((g) => g.subject === id).sort((a, b) => a.date.localeCompare(b.date));
      const current = list.filter((g) => getQuarter(g.date) === quarter);
      return { id, avg: average(list.map((g) => g.value)), current: current.slice(-8) };
    });
    const records = Object.values(attendance)
      .filter((r) => student.id in r.records)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((r) => ({ date: r.date, status: r.records[student.id] }));
    const present = records.filter((r) => r.status === 'present').length;
    return {
      avg: average(own.map((g) => g.value)),
      count: own.length,
      subjects,
      recent: records.slice(0, 14).reverse(),
      attendance: percent(present, records.length),
      absent: records.length - present,
    };
  }, [grades, attendance, student.id, quarter, schoolYear.start]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal
      open
      onClose={onClose}
      title={fullName(student)}
      description={t('classes.className', { name: classMap.get(student.classId)?.name ?? '—' })}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button icon={Pencil} onClick={onEdit}>
            {t('common.edit')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar firstName={student.firstName} lastName={student.lastName} size="lg" />
        <div className="flex flex-wrap gap-2">
          <Badge tone="blue" icon={School}>
            {classMap.get(student.classId)?.name ?? '—'}
          </Badge>
          <Badge tone="slate" icon={UserRound}>
            {t(`genders.${student.gender || 'male'}`)}
          </Badge>
          {student.parentPhone && (
            <Badge tone="slate" icon={Phone}>
              {student.parentPhone}
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-orange-50 p-3 text-center">
          <Star className="mx-auto h-4 w-4 text-orange-600" />
          <p className="mt-1 text-xl font-bold text-slate-900">{data.avg == null ? '—' : data.avg.toFixed(2)}</p>
          <p className="text-xs text-slate-500">{t('common.average')}</p>
        </div>
        <div className="rounded-xl bg-blue-50 p-3 text-center">
          <Star className="mx-auto h-4 w-4 text-blue-600" />
          <p className="mt-1 text-xl font-bold text-slate-900">{data.count}</p>
          <p className="text-xs text-slate-500">{t('students.gradesCount')}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3 text-center">
          <CalendarCheck className="mx-auto h-4 w-4 text-emerald-600" />
          <p className="mt-1 text-xl font-bold text-slate-900">{formatPercent(data.attendance, 0)}</p>
          <p className="text-xs text-slate-500">{t('attendance.short')}</p>
        </div>
      </div>

      <h4 className="mt-6 mb-2 text-sm font-semibold text-slate-800">
        {t('students.subjectResults')} <span className="font-normal text-slate-400">· {quarterName(quarter)}</span>
      </h4>
      <div className="overflow-hidden rounded-xl border border-slate-100">
        {data.subjects.map((s) => (
          <div key={s.id} className="flex items-center gap-3 border-b border-slate-100 px-4 py-2.5 last:border-b-0">
            <span className="w-28 shrink-0 text-sm font-medium text-slate-700">{subjectName(s.id)}</span>
            <div className="flex flex-1 flex-wrap gap-1">
              {s.current.length === 0 ? (
                <span className="text-xs text-slate-400">—</span>
              ) : (
                s.current.map((g) => <GradeChip key={g.id} value={g.value} size="xs" title={formatDate(g.date)} />)
              )}
            </div>
            <AverageBadge value={s.avg} level={gradeLevel(s.avg)} />
          </div>
        ))}
      </div>

      <h4 className="mt-6 mb-2 text-sm font-semibold text-slate-800">
        {t('students.recentAttendance')}{' '}
        {data.absent > 0 && <span className="font-normal text-slate-400">· {t('students.absentDays', { n: data.absent })}</span>}
      </h4>
      {data.recent.length === 0 ? (
        <p className="text-sm text-slate-500">{t('attendance.historyEmpty')}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {data.recent.map((r) => (
            <span
              key={r.date}
              title={`${formatDate(r.date)} — ${r.status === 'present' ? t('attendance.present') : t('attendance.absent')}`}
              className={cn(
                'grid h-9 w-11 place-items-center rounded-lg text-[11px] font-semibold tabular-nums',
                r.status === 'present' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15' : 'bg-red-50 text-red-700 ring-1 ring-red-600/20',
              )}
            >
              {formatNumericDate(r.date).slice(0, 5)}
            </span>
          ))}
        </div>
      )}
    </Modal>
  );
}
