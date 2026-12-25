import { TriangleAlert } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { useI18n } from '../../context/LanguageContext';

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText, cancelText, variant = 'danger' }) {
  const { t } = useI18n();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      icon={TriangleAlert}
      iconTone={variant === 'danger' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {cancelText ?? t('common.cancel')}
          </Button>
          <Button
            variant={variant}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmText ?? t('common.delete')}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-slate-600">{message}</div>
    </Modal>
  );
}
