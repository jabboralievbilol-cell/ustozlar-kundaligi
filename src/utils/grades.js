/** 10 ballik tizim. Chegaralar bazada ham bor: supabase/schema.sql → grades.value */
export const GRADE_MIN = 1;
export const GRADE_MAX = 10;
export const GRADE_VALUES = Array.from({ length: GRADE_MAX - GRADE_MIN + 1 }, (_, i) => GRADE_MIN + i);

/** Daraja: yuqoridan pastga. Nomlari: grades.labels.<id> */
export const GRADE_LEVELS = [
  { id: 'excellent', min: 9, range: '9–10' },
  { id: 'good', min: 7, range: '7–8' },
  { id: 'fair', min: 5, range: '5–6' },
  { id: 'poor', min: GRADE_MIN, range: '1–4' },
];

/** Har bir daraja uchun ranglar. Klasslar to‘liq yozilgan — Tailwind ularni topishi uchun. */
export const LEVEL_STYLES = {
  excellent: {
    solid: 'bg-emerald-600 text-white',
    soft: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    bar: 'bg-emerald-600',
    hover: 'hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700',
  },
  good: {
    solid: 'bg-blue-600 text-white',
    soft: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    bar: 'bg-blue-600',
    hover: 'hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700',
  },
  fair: {
    solid: 'bg-amber-500 text-amber-950',
    soft: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    bar: 'bg-amber-500',
    hover: 'hover:border-amber-400 hover:bg-amber-50 hover:text-amber-800',
  },
  poor: {
    solid: 'bg-red-600 text-white',
    soft: 'bg-red-50 text-red-700 ring-red-600/20',
    bar: 'bg-red-600',
    hover: 'hover:border-red-400 hover:bg-red-50 hover:text-red-700',
  },
};

export function average(values) {
  if (!values || values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** O‘rtacha bahoni butun bahoga aylantiradi (8.5 → 9). */
export function roundGrade(avg) {
  if (avg == null) return null;
  return Math.min(GRADE_MAX, Math.max(GRADE_MIN, Math.round(avg)));
}

/** Baho yoki o‘rtacha bahoning darajasi: rangi va nomi shunga qarab tanlanadi. */
export function gradeLevel(value) {
  const grade = roundGrade(value);
  return grade == null ? null : GRADE_LEVELS.find((l) => grade >= l.min).id;
}

/** Baholarni darajalar bo‘yicha sanaydi: { excellent: 3, good: 5, ... } */
export function countByLevel(values) {
  const counts = Object.fromEntries(GRADE_LEVELS.map((l) => [l.id, 0]));
  for (const v of values) counts[gradeLevel(v)] += 1;
  return counts;
}
