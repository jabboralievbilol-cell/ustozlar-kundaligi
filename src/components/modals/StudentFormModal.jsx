import { useState } from 'react';
import { Phone, School, UserPlus, UserRound } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { GENDERS } from '../../data/constants';
import { cn, sortClasses } from '../../utils/helpers';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Label, Select } from '../ui/Field';

const NEW_CLASS = '__new__';
const NAME_RE = /^[\p{L}\s'‘’`ʻʼ-]+$/u;

/** O‘quvchi qo‘shish / tahrirlash. Kerakli sinf bo‘lmasa, shu oynaning o‘zida yaratiladi. */
export default function StudentFormModal({ student, defaultClassId, onClose }) {
  const { classes, addClass, addStudent, updateStudent } = useData();
  const { t } = useI18n();
  const toast = useToast();
  const isEdit = Boolean(student);
  const sorted = sortClasses(classes);
  const [form, setForm] = useState({
    firstName: student?.firstName ?? '',
    lastName: student?.lastName ?? '',
    classId: student?.classId ?? defaultClassId ?? sorted[0]?.id ?? NEW_CLASS,
    newClass: '',
    gender: student?.gender ?? 'male',
    parentPhone: student?.parentPhone ?? '',
  });
  const [errors, setErrors] = useState({});
  /** Maydonlar soni toq bo‘lsa, telefon butun qatorni egallaydi (oynada bo‘sh joy qolmasin). */
  const phoneFullRow = sorted.length > 0 !== (form.classId === NEW_CLASS);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((err) => ({ ...err, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.firstName.trim()) next.firstName = t('students.errors.firstName');
    else if (!NAME_RE.test(form.firstName.trim())) next.firstName = t('students.errors.lettersOnly');
    if (!form.lastName.trim()) next.lastName = t('students.errors.lastName');
    else if (!NAME_RE.test(form.lastName.trim())) next.lastName = t('students.errors.lettersOnly');
    if (form.classId === NEW_CLASS) {
      const className = form.newClass.trim();
      if (!className) next.newClass = t('classes.nameRequired');
      else if (className.length > 12) next.newClass = t('classes.nameTooLong');
    }
    if (form.parentPhone && !/^[+\d\s()-]{7,20}$/.test(form.parentPhone.trim())) next.parentPhone = t('students.errors.phone');
    return next;
  };

  const submit = (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const name = `${form.lastName.trim()} ${form.firstName.trim()}`;
    let target = classes.find((c) => c.id === form.classId);
    if (!target) {
      // Shu nomli sinf allaqachon bo‘lsa, o‘quvchi o‘shanga qo‘shiladi
      const className = form.newClass.trim();
      target = classes.find((c) => c.name.toLowerCase() === className.toLowerCase()) ?? addClass({ name: className });
    }
    const data = { ...form, classId: target.id, className: target.name };
    if (isEdit) {
      updateStudent(student.id, data);
      toast.success(t('students.updatedToast', { name }));
    } else {
      addStudent(data);
      toast.success(t('students.addedToast', { name }));
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? t('students.editTitle') : t('students.addTitle')}
      description={isEdit ? t('students.editHint') : t('students.addHint')}
      icon={UserPlus}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="student-form">
            {isEdit ? t('common.saveChanges') : t('students.add')}
          </Button>
        </>
      }
    >
      <form id="student-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <Input id="st-first" label={t('students.firstName')} required icon={UserRound} placeholder={t('students.firstNamePlaceholder')} value={form.firstName} onChange={set('firstName')} error={errors.firstName} autoFocus maxLength={40} />
        <Input id="st-last" label={t('students.lastName')} required icon={UserRound} placeholder={t('students.lastNamePlaceholder')} value={form.lastName} onChange={set('lastName')} error={errors.lastName} maxLength={40} />
        {sorted.length > 0 && (
          <Select id="st-class" label={t('common.class')} required icon={School} value={form.classId} onChange={set('classId')}>
            {sorted.map((c) => (
              <option key={c.id} value={c.id}>
                {t('classes.className', { name: c.name })}
              </option>
            ))}
            <option value={NEW_CLASS}>{t('students.newClass')}</option>
          </Select>
        )}
        {form.classId === NEW_CLASS && (
          <Input id="st-new-class" label={t('classes.name')} required icon={School} placeholder={t('classes.namePlaceholder')} value={form.newClass} onChange={set('newClass')} error={errors.newClass} maxLength={20} />
        )}
        <div>
          <Label>{t('students.gender')}</Label>
          <div className="grid h-10 grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {GENDERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setForm((f) => ({ ...f, gender: g }))}
                className={cn(
                  'rounded-lg text-sm font-semibold transition',
                  form.gender === g ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/70' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                {t(`genders.${g}`)}
              </button>
            ))}
          </div>
        </div>
        <Input
          id="st-phone"
          type="tel"
          wrapperClassName={phoneFullRow ? 'sm:col-span-2' : undefined}
          label={t('students.parentPhone')}
          icon={Phone}
          placeholder="+998 90 123 45 67"
          value={form.parentPhone}
          onChange={set('parentPhone')}
          error={errors.parentPhone}
          maxLength={20}
        />
      </form>
    </Modal>
  );
}
