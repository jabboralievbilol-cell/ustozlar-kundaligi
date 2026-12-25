import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useI18n } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { isMissingSchema } from '../lib/cloud';

/** Chiqishdan oldin yuborilmagan o‘zgarishlarni saqlaydi. Tizimga kirilmagan bo‘lsa null qaytaradi. */
export function useSignOut() {
  const { user, signOut } = useAuth();
  const { sync } = useData();
  const { t } = useI18n();
  const toast = useToast();
  if (!user || !sync) return null;
  return async () => {
    try {
      if (sync.pending) await sync.flush();
    } catch (error) {
      // Jadvallar hali yo‘q bo‘lsa, jurnal shu brauzerda qoladi va qayta kirganda ochiladi
      if (!isMissingSchema(error) || !sync.persisted) {
        toast.error(t('auth.signOutPending'));
        return;
      }
    }
    await signOut();
  };
}
