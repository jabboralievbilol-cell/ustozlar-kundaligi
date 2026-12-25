import { useState } from 'react';
import { CircleAlert, Eye, EyeOff, Info, MailCheck } from 'lucide-react';
import { isKnownTeacher, useAuth } from '../context/AuthContext';
import { useI18n } from '../context/LanguageContext';
import AuthShell from '../components/auth/AuthShell';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Field';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

/** Kirish sahifasi: yangi ustozdan ism, email va parol, qaytgan ustozdan email va parol so‘raladi. */
export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const { t } = useI18n();
  const [isRegister, setIsRegister] = useState(() => !isKnownTeacher());
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((err) => ({ ...err, [field]: undefined }));
    setFormError('');
  };

  const switchTo = (register) => {
    setIsRegister(register);
    setErrors({});
    setFormError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const firstName = form.firstName.trim();
    const email = form.email.trim();
    const { password } = form;
    const next = {};
    if (isRegister && !firstName) next.firstName = t('profile.errors.firstName');
    if (!EMAIL_RE.test(email)) next.email = t('auth.errors.email');
    if (!password) next.password = t('auth.errors.passwordRequired');
    else if (isRegister && password.length < MIN_PASSWORD) next.password = t('auth.errors.weakPassword', { n: MIN_PASSWORD });
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const result = isRegister ? await signUp({ email, password, firstName, lastName: form.lastName.trim() }) : await signIn(email, password);
    setBusy(false);
    if (result.error) setFormError(t(`auth.errors.${result.error}`, { n: MIN_PASSWORD }));
    else if (result.needsConfirmation) setSentTo(email);
  };

  if (sentTo) {
    return (
      <AuthShell icon={MailCheck} title={t('auth.checkEmail')} description={t('auth.checkEmailText', { email: sentTo })}>
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            setSentTo('');
            switchTo(false);
          }}
        >
          {t('auth.backToLogin')}
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t(isRegister ? 'auth.registerTitle' : 'auth.loginTitle')} description={t(isRegister ? 'auth.registerHint' : 'auth.loginHint')}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {isRegister && (
          <div className="grid grid-cols-2 gap-3">
            <Input id="auth-first" className="h-11" label={t('profile.firstName')} autoComplete="given-name" placeholder="Azizbek" value={form.firstName} onChange={set('firstName')} error={errors.firstName} maxLength={40} />
            <Input id="auth-last" className="h-11" label={t('profile.lastName')} autoComplete="family-name" placeholder="Karimov" value={form.lastName} onChange={set('lastName')} maxLength={40} />
          </div>
        )}
        <Input id="auth-email" className="h-11" type="email" label={t('auth.email')} autoComplete="email" placeholder="name@example.com" value={form.email} onChange={set('email')} error={errors.email} />
        <div>
          <div className="relative">
            <Input
              id="auth-password"
              className="h-11 pr-11"
              type={showPassword ? 'text' : 'password'}
              label={t('auth.password')}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder="••••••••"
              value={form.password}
              onChange={set('password')}
              error={errors.password}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute top-8 right-1.5 grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {isRegister && !errors.password && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Info className="h-3.5 w-3.5 shrink-0" />
              {t('auth.passwordHint', { n: MIN_PASSWORD })}
            </p>
          )}
        </div>

        {formError && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? t('auth.wait') : t(isRegister ? 'auth.continue' : 'auth.login')}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        {t(isRegister ? 'auth.haveAccount' : 'auth.noAccount')}{' '}
        <button id="auth-switch" type="button" onClick={() => switchTo(!isRegister)} className="rounded font-bold text-slate-900 transition hover:text-blue-600">
          {t(isRegister ? 'auth.login' : 'auth.register')}
        </button>
      </p>
    </AuthShell>
  );
}
