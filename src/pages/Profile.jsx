import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  Check,
  Database,
  Download,
  Globe,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  Save,
  School,
  Star,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGES, SUBJECTS, TEACHER_CATEGORIES } from '../data/constants';
import { classGradient, cn, downloadJSON, sortClasses } from '../utils/helpers';
import { toISODate } from '../utils/date';
import PageHeader from '../components/ui/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Input, Label, Select, Textarea } from '../components/ui/Field';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm font-medium text-slate-800">{value || '—'}</p>
      </div>
    </div>
  );
}

export default function Profile() {
  const { profile, classes, students, grades, attendance, activities, sync, updateProfile, resetDemoData, clearAllData } = useData();
  const { t, lang, setLang, subjectName, teacherTitle } = useI18n();
  const toast = useToast();
  const sortedClasses = useMemo(() => sortClasses(classes), [classes]);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null); // 'reset' | 'clear'

  const myClassIds = (profile.classIds || []).filter((id) => classes.some((c) => c.id === id));
  const myClasses = sortedClasses.filter((c) => myClassIds.includes(c.id));
  const myStudents = students.filter((s) => myClassIds.includes(s.classId)).length;
  const mySubjectGrades = grades.filter((g) => g.subject === profile.subject).length;

  const startEdit = () => {
    setForm({ ...profile, classIds: myClassIds });
    setErrors({});
    setEditing(true);
  };

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((err) => ({ ...err, [field]: undefined }));
  };

  const toggleClass = (id) =>
    setForm((f) => ({ ...f, classIds: f.classIds.includes(id) ? f.classIds.filter((c) => c !== id) : [...f.classIds, id] }));

  const save = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.firstName.trim()) next.firstName = t('profile.errors.firstName');
    if (form.email && !EMAIL_RE.test(form.email.trim())) next.email = t('profile.errors.email');
    const exp = Number(form.experience);
    if (form.experience !== '' && (Number.isNaN(exp) || exp < 0 || exp > 60)) next.experience = t('profile.errors.experience');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    updateProfile({
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: (form.email || '').trim(),
      phone: (form.phone || '').trim(),
      school: (form.school || '').trim(),
      bio: (form.bio || '').trim(),
      experience: form.experience === '' ? 0 : exp,
    });
    setEditing(false);
    toast.success(t('profile.savedToast'));
  };

  const exportData = () => {
    downloadJSON(`ustozlar-kundaligi-${toISODate()}.json`, { exportedAt: new Date().toISOString(), profile, classes, students, grades, attendance, activities });
    toast.success(t('profile.exportedToast'));
  };

  return (
    <>
      <PageHeader
        title={t('profile.title')}
        description={t('profile.description')}
        actions={
          !editing && (
            <Button icon={Pencil} onClick={startEdit}>
              {t('profile.edit')}
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Profil kartasi */}
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="relative h-28 bg-linear-to-br from-blue-600 via-blue-700 to-navy-800">
              <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-xl" />
            </div>
            <div className="relative -mt-12 px-6 pb-6">
              <Avatar firstName={profile.firstName} lastName={profile.lastName} size="xl" className="shadow-lg ring-4 ring-white" />
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                {profile.firstName} {profile.lastName}
              </h2>
              <p className="text-sm text-slate-500">{teacherTitle(profile.subject)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="blue" icon={Award}>
                  {t(`categories.${profile.category || 'specialist'}`)}
                </Badge>
                <Badge tone="green" icon={Briefcase}>
                  {t('profile.experienceYears', { n: profile.experience || 0 })}
                </Badge>
              </div>
              {profile.bio && <p className="mt-4 text-sm leading-relaxed text-slate-600">{profile.bio}</p>}

              <div className="mt-5 grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-100 py-3 text-center">
                <div>
                  <p className="text-lg font-bold text-slate-900">{myClasses.length}</p>
                  <p className="text-[11px] text-slate-500">{t('nav.classesCount')}</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">{myStudents}</p>
                  <p className="text-[11px] text-slate-500">{t('nav.studentsCount')}</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">{mySubjectGrades}</p>
                  <p className="text-[11px] text-slate-500">{t('profile.gradesGiven')}</p>
                </div>
              </div>

              <div className="mt-4 divide-y divide-slate-100">
                <InfoRow icon={Phone} label={t('profile.phone')} value={profile.phone} />
                <InfoRow icon={Mail} label={t('profile.email')} value={profile.email} />
                <InfoRow icon={Building2} label={t('profile.school')} value={profile.school} />
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-2">
          {/* Ma’lumotlar / tahrirlash */}
          <Card>
            <CardHeader
              title={editing ? t('profile.editTitle') : t('profile.info')}
              subtitle={editing ? t('profile.editHint') : t('profile.infoHint')}
              icon={UserRound}
            />
            {editing ? (
              <form onSubmit={save} noValidate className="p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input id="pf-first" label={t('profile.firstName')} required icon={UserRound} value={form.firstName} onChange={set('firstName')} error={errors.firstName} maxLength={40} />
                  <Input id="pf-last" label={t('profile.lastName')} icon={UserRound} value={form.lastName} onChange={set('lastName')} maxLength={40} />
                  <Select id="pf-subject" label={t('profile.subject')} icon={BookOpen} value={form.subject} onChange={set('subject')}>
                    <option value="">{t('profile.noSubject')}</option>
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {subjectName(s)}
                      </option>
                    ))}
                  </Select>
                  <Select id="pf-category" label={t('profile.category')} icon={Award} value={form.category} onChange={set('category')}>
                    {TEACHER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {t(`categories.${c}`)}
                      </option>
                    ))}
                  </Select>
                  <Input id="pf-exp" type="number" min={0} max={60} label={t('profile.experience')} icon={Briefcase} value={form.experience} onChange={set('experience')} error={errors.experience} />
                  <Input id="pf-phone" type="tel" label={t('profile.phone')} icon={Phone} value={form.phone} onChange={set('phone')} placeholder="+998 90 123 45 67" maxLength={20} />
                  <Input id="pf-email" type="email" label={t('profile.email')} icon={Mail} value={form.email} onChange={set('email')} error={errors.email} placeholder="name@example.com" />
                  <Input id="pf-school" label={t('profile.school')} icon={Building2} value={form.school} onChange={set('school')} maxLength={80} />
                  <Textarea id="pf-bio" label={t('profile.bio')} value={form.bio} onChange={set('bio')} wrapperClassName="md:col-span-2" maxLength={300} />
                </div>

                <div className="mt-5">
                  <Label>{t('profile.classes')}</Label>
                  {sortedClasses.length === 0 ? (
                    <p className="text-sm text-slate-500">{t('classes.empty')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {sortedClasses.map((c) => {
                        const active = form.classIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleClass(c.id)}
                            aria-pressed={active}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition',
                              active ? 'border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/25' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700',
                            )}
                          >
                            {active ? <Check className="h-4 w-4" /> : <School className="h-4 w-4" />}
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <Button variant="secondary" icon={X} onClick={() => setEditing(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button type="submit" icon={Save}>
                    {t('common.saveChanges')}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="p-5">
                <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                  {[
                    [t('profile.firstName'), profile.firstName],
                    [t('profile.lastName'), profile.lastName],
                    [t('profile.subject'), SUBJECTS.includes(profile.subject) ? subjectName(profile.subject) : t('profile.noSubject')],
                    [t('profile.category'), t(`categories.${profile.category || 'specialist'}`)],
                    [t('profile.experience'), t('profile.experienceYears', { n: profile.experience || 0 })],
                    [t('profile.school'), profile.school],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-medium text-slate-500">{label}</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-800">{value || '—'}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6">
                  <p className="text-xs font-medium text-slate-500">{t('profile.classes')}</p>
                  {myClasses.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">{t('profile.noClasses')}</p>
                  ) : (
                    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {myClasses.map((c) => (
                        <div key={c.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-linear-to-br text-sm font-bold text-white shadow', classGradient(c.name))}>{c.name}</span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">{c.name}</p>
                            <p className="text-xs text-slate-500">{t('attendance.studentsCount', { n: students.filter((s) => s.classId === c.id).length })}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>

          {/* Sozlamalar */}
          <Card>
            <CardHeader title={t('profile.settings')} subtitle={t(sync && !sync.localOnly ? 'profile.settingsHintCloud' : 'profile.settingsHint')} icon={Database} iconTone="bg-slate-100 text-slate-600" />
            <div className="divide-y divide-slate-100">
              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t('profile.language')}</p>
                    <p className="text-xs text-slate-500">{t('profile.languageHint')}</p>
                  </div>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLang(l.code)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                        lang === l.code ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/70' : 'text-slate-500 hover:text-slate-800',
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Download className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t('profile.export')}</p>
                    <p className="text-xs text-slate-500">{t('profile.exportHint')}</p>
                  </div>
                </div>
                <Button variant="secondary" icon={Download} onClick={exportData}>
                  {t('profile.exportButton')}
                </Button>
              </div>

              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-orange-50 text-orange-600">
                    <RotateCcw className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t('profile.reset')}</p>
                    <p className="text-xs text-slate-500">{t('profile.resetHint')}</p>
                  </div>
                </div>
                <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirm('reset')}>
                  {t('profile.resetButton')}
                </Button>
              </div>

              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t('profile.clear')}</p>
                    <p className="text-xs text-slate-500">{t('profile.clearHint')}</p>
                  </div>
                </div>
                <Button variant="danger" icon={Trash2} onClick={() => setConfirm('clear')}>
                  {t('profile.clearButton')}
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { icon: Users, label: t('nav.studentsCount'), value: students.length, tone: 'bg-blue-50 text-blue-600' },
              { icon: Star, label: t('profile.allGrades'), value: grades.length, tone: 'bg-orange-50 text-orange-600' },
              { icon: CalendarCheck, label: t('profile.attendanceRecords'), value: Object.keys(attendance).length, tone: 'bg-emerald-50 text-emerald-600' },
            ].map(({ icon: Icon, label, value, tone }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <span className={cn('grid h-10 w-10 place-items-center rounded-xl', tone)}>
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900">{value}</p>
                  <p className="text-xs text-slate-500">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'reset'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          resetDemoData();
          setEditing(false);
          toast.success(t('profile.resetToast'));
        }}
        title={t('profile.resetTitle')}
        message={t('profile.resetMessage')}
        confirmText={t('profile.resetButton')}
        variant="warning"
      />
      <ConfirmDialog
        open={confirm === 'clear'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          clearAllData();
          setEditing(false);
          toast.success(t('profile.clearedToast'));
        }}
        title={t('profile.clearTitle')}
        message={t('profile.clearMessage')}
        confirmText={t('profile.clearButton')}
      />
    </>
  );
}
