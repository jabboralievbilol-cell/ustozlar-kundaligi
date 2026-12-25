import { useEffect, useState } from 'react';

/**
 * useState + useEffect: qiymat localStorage dan o‘qiladi va har o‘zgarganda qayta yoziladi.
 * initialValue funksiya bo‘lsa, faqat localStorage bo‘sh bo‘lganda chaqiriladi.
 * enabled = false bo‘lsa oddiy useState kabi ishlaydi (Supabase rejimida shunday).
 */
export function useLocalStorage(key, initialValue, enabled = true) {
  const [value, setValue] = useState(() => {
    if (enabled) {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) return JSON.parse(raw);
      } catch (error) {
        console.warn(`localStorage o‘qishda xatolik (${key}):`, error);
      }
    }
    return typeof initialValue === 'function' ? initialValue() : initialValue;
  });

  useEffect(() => {
    if (!enabled) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`localStorage ga yozishda xatolik (${key}):`, error);
    }
  }, [key, value, enabled]);

  return [value, setValue];
}
