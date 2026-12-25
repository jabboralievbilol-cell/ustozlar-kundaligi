import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS, LANGUAGES, SUBJECTS } from '../data/constants';
import { translations } from '../i18n';
import { formatDate, formatLongDate, toISODate, weekdayName, weekdayShort } from '../utils/date';

const LanguageContext = createContext(null);

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

function interpolate(text, params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => (params[name] != null ? String(params[name]) : match));
}

export function LanguageProvider({ children }) {
  const [storedLang, setLang] = useLocalStorage(STORAGE_KEYS.language, 'uz');
  const lang = LANGUAGES.some((l) => l.code === storedLang) ? storedLang : 'uz';

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  /** t('nav.dashboard') yoki t('attendance.saved', { count: 5 }) */
  const t = useCallback(
    (key, params) => {
      const value = lookup(translations[lang], key) ?? lookup(translations.uz, key);
      if (typeof value !== 'string') return key;
      return interpolate(value, params);
    },
    [lang],
  );

  const timeAgo = useCallback(
    (timestamp, now = Date.now()) => {
      const minutes = Math.floor(Math.max(0, now - timestamp) / 60000);
      if (minutes < 1) return t('time.justNow');
      if (minutes < 60) return t('time.minutesAgo', { n: minutes });
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return t('time.hoursAgo', { n: hours });
      const days = Math.floor(hours / 24);
      if (days === 1) return t('time.yesterday');
      if (days < 7) return t('time.daysAgo', { n: days });
      return formatDate(toISODate(new Date(timestamp)), lang);
    },
    [t, lang],
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t,
      timeAgo,
      formatDate: (iso) => formatDate(iso, lang),
      formatLongDate: (iso) => formatLongDate(iso, lang),
      weekday: (iso) => weekdayName(iso, lang),
      weekdayShort: (iso) => weekdayShort(iso, lang),
      subjectName: (id) => t(`subjects.${id}`),
      // Fan tanlanmagan bo‘lsa — «Fan tanlanmagan»
      teacherTitle: (id) => (SUBJECTS.includes(id) ? t('profile.teacherOf', { subject: t(`subjects.${id}`) }) : t('profile.noSubject')),
      quarterName: (n) => t('quarters.name', { n }),
    }),
    [lang, setLang, t, timeAgo],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n faqat LanguageProvider ichida ishlatiladi');
  return ctx;
}
