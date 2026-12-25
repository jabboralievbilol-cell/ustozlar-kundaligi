import { useState } from 'react';
import { DoorOpen, School, UserRound } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input } from '../ui/Field';

/** Sinf qo‘shish / tahrirlash. Ota komponent har ochilganda yangi `key` beradi. */
export default function ClassFormModal({ cls, onClose }) {
  const { classes, teacherName, addClass, updateClass } = useData();
  const { t } = useI18n();
  const toast = useToast();
  const isEdit = Boolean(cls);
  const [form, setForm] = useState({ name: cls?.name ?? '', leader: cls?.leader ?? teacherName, room: cls?.room ?? '' });
  const [error, setError] = useState('');

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (field === 'name') setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return setError(t('classes.nameRequired'));
    if (name.length > 12) return setError(t('classes.nameTooLong'));
    const duplicate = classes.some((c) => c.id !== cls?.id && c.name.toLowerCase() === name.toLowerCase());
    if (duplicate) return setError(t('classes.nameExists', { name }));

    if (isEdit) {
      updateClass(cls.id, form);
      toast.success(t('classes.updatedToast', { name }));
    } else {
      addClass(form);
      toast.success(t('classes.addedToast', { name }));
    }
    onClose();
    return undefined;
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? t('classes.editTitle') : t('classes.addTitle')}
      description={isEdit ? t('classes.editHint') : t('classes.addHint')}
      icon={School}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="class-form">
            {isEdit ? t('common.saveChanges') : t('classes.add')}
          </Button>
        </>
      }
    >
      <form id="class-form" onSubmit={submit} className="space-y-4">
        <Input id="class-name" label={t('classes.name')} required icon={School} placeholder={t('classes.namePlaceholder')} value={form.name} onChange={set('name')} error={error} autoFocus maxLength={20} />
        <Input id="class-leader" label={t('classes.leader')} icon={UserRound} placeholder={t('classes.leaderPlaceholder')} value={form.leader} onChange={set('leader')} maxLength={60} />
        <Input id="class-room" label={t('classes.room')} icon={DoorOpen} placeholder={t('classes.roomPlaceholder')} value={form.room} onChange={set('room')} maxLength={10} />
      </form>
    </Modal>
  );
}
