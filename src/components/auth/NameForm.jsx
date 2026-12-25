import { useState } from 'react';
import { UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/LanguageContext';
import Button from '../ui/Button';
import { Input } from '../ui/Field';
import FullScreen from './FullScreen';

/** Hisobda ism bo‘lmasa (masalan, hisob Supabase panelida ochilgan), jurnaldan oldin so‘raydi. */
export default function NameForm() {
  const { saveName, signOut } = useAuth();
  const { t } = useI18n();
  const [firstName, setFirstName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const name = firstName.trim();
    if (!name) {
      setError(t('profile.errors.firstName'));
      return;
    }
    setBusy(true);
    const result = await saveName(name);
    setBusy(false);
    if (result.error) setError(t(`auth.errors.${result.error}`, { n: 8 }));
  };

  return (
    <FullScreen title={t('auth.nameTitle')}>
      <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm">
        <Input
          id="name-first"
          label={t('profile.firstName')}
          icon={UserRound}
          autoComplete="given-name"
          value={firstName}
          onChange={(e) => {
            setFirstName(e.target.value);
            setError('');
          }}
          error={error}
          maxLength={40}
        />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {t(busy ? 'auth.wait' : 'auth.continue')}
        </Button>
      </form>
      <Button className="mx-auto mt-3" variant="ghost" onClick={signOut}>
        {t('auth.signOut')}
      </Button>
    </FullScreen>
  );
}
