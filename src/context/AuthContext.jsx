import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isCloudConfigured, supabase } from '../lib/supabase';
import { STORAGE_KEYS } from '../data/constants';

const AuthContext = createContext(null);

/** Supabase xato kodini tarjima kalitiga aylantiradi: auth.errors.<kalit> */
function errorKey(error) {
  const map = {
    invalid_credentials: 'invalidCredentials',
    email_not_confirmed: 'emailNotConfirmed',
    user_already_exists: 'userExists',
    email_exists: 'userExists',
    weak_password: 'weakPassword',
    signup_disabled: 'signupDisabled',
    over_email_send_rate_limit: 'emailLimit',
    over_request_rate_limit: 'tooMany',
    email_address_not_authorized: 'emailNotAllowed',
    email_address_invalid: 'email',
    validation_failed: 'email',
  };
  if (map[error.code]) return map[error.code];
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return 'network';
  return 'unknown';
}

/** Shu brauzerda kimdir oldin kirganmi? Kirmagan bo‘lsa, avval ism va email so‘raladi. */
export function isKnownTeacher() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.knownTeacher) === '1';
  } catch {
    return false;
  }
}

function rememberTeacher() {
  try {
    window.localStorage.setItem(STORAGE_KEYS.knownTeacher, '1');
  } catch {
    // Xotira yopiq bo‘lsa, keyingi safar ham tanishuv formasi chiqadi
  }
}

const RETRY_DELAYS = [800, 2000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Ulanish bir lahzaga uzilsa yoki server vaqtincha javob bermasa, so‘rov yana 2 marta yuboriladi. */
async function withRetry(call) {
  for (let attempt = 0; ; attempt += 1) {
    const result = await call();
    const { error } = result;
    const temporary = error && (error.name === 'AuthRetryableFetchError' || !error.status || error.status >= 500);
    if (!temporary || attempt >= RETRY_DELAYS.length) return result;
    await wait(RETRY_DELAYS[attempt]);
  }
}

export function AuthProvider({ children }) {
  // undefined — tekshirilmoqda, null — kirilmagan, obyekt — kirilgan
  const [user, setUser] = useState(isCloudConfigured ? undefined : null);

  useEffect(() => {
    if (!isCloudConfigured) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const next = session?.user ?? null;
      if (next) rememberTeacher();
      // Token yangilanganda foydalanuvchi o‘zgarmaydi — jurnal qayta yuklanmaydi
      setUser((prev) => (event !== 'USER_UPDATED' && prev && next && prev.id === next.id ? prev : next));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { error } = await withRetry(() => supabase.auth.signInWithPassword({ email, password }));
    return error ? { error: errorKey(error) } : {};
  }, []);

  const signUp = useCallback(async ({ email, password, firstName, lastName }) => {
    const { data, error } = await withRetry(() =>
      supabase.auth.signUp({
        email,
        password,
        options: {
          data: { first_name: firstName, last_name: lastName },
          emailRedirectTo: window.location.origin + window.location.pathname,
        },
      }),
    );
    // Email band bo‘lsa Supabase xato yoki bo‘sh identities qaytaradi
    const exists = error ? errorKey(error) === 'userExists' : data.user?.identities?.length === 0;
    if (exists) {
      // Hisob bor va parol to‘g‘ri bo‘lsa, ustoz xato ko‘rmasdan o‘z jurnaliga kiradi
      const login = await withRetry(() => supabase.auth.signInWithPassword({ email, password }));
      return login.error ? { error: 'userExists' } : {};
    }
    if (error) return { error: errorKey(error) };
    // Supabase’da «Confirm email» o‘chirilgan bo‘lsa session darhol keladi va ustoz jurnalga kiradi
    return { needsConfirmation: !data.session };
  }, []);

  const saveName = useCallback(async (firstName) => {
    const { error } = await withRetry(() => supabase.auth.updateUser({ data: { first_name: firstName } }));
    return error ? { error: errorKey(error) } : {};
  }, []);

  const signOut = useCallback(() => supabase.auth.signOut({ scope: 'local' }), []);

  const value = useMemo(() => ({ user, signIn, signUp, saveName, signOut }), [user, signIn, signUp, saveName, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth faqat AuthProvider ichida ishlatiladi');
  return ctx;
}
