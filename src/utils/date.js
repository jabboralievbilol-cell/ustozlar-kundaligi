const LOCALES = {
  uz: {
    months: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
    weekdays: ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
    weekdaysShort: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'],
    date: (d, m, y) => `${d}-${m} ${y}`,
  },
  ru: {
    months: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    weekdays: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
    weekdaysShort: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
    date: (d, m, y) => `${d} ${m} ${y}`,
  },
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    weekdaysShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    date: (d, m, y) => `${d} ${m} ${y}`,
  },
};

const locale = (lang) => LOCALES[lang] || LOCALES.uz;
const pad = (n) => String(n).padStart(2, '0');

/** Mahalliy vaqt bo‘yicha YYYY-MM-DD (toISOString UTC ga o‘tkazib yuboradi, shuning uchun ishlatilmaydi). */
export function toISODate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function shiftISODate(iso, days) {
  return toISODate(addDays(parseISODate(iso), days));
}

export function isSunday(iso) {
  return parseISODate(iso).getDay() === 0;
}

/** uz: 9-dekabr 2026 · ru: 9 декабря 2026 · en: 9 December 2026 */
export function formatDate(iso, lang = 'uz') {
  const d = parseISODate(iso);
  const l = locale(lang);
  return l.date(d.getDate(), l.months[d.getMonth()], d.getFullYear());
}

/** Chorshanba, 9-dekabr 2026 */
export function formatLongDate(iso, lang = 'uz') {
  return `${locale(lang).weekdays[parseISODate(iso).getDay()]}, ${formatDate(iso, lang)}`;
}

export function weekdayName(iso, lang = 'uz') {
  return locale(lang).weekdays[parseISODate(iso).getDay()];
}

export function weekdayShort(iso, lang = 'uz') {
  return locale(lang).weekdaysShort[parseISODate(iso).getDay()];
}

/** 09.12 */
export function formatShortDate(iso) {
  const d = parseISODate(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

/** 09.12.2026 */
export function formatNumericDate(iso) {
  const d = parseISODate(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function formatTime(timestamp) {
  const d = new Date(timestamp);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateTime(timestamp) {
  return `${formatNumericDate(toISODate(new Date(timestamp)))}, ${formatTime(timestamp)}`;
}

/**
 * O‘quv yili 1-sentabrdan boshlanadi.
 * Choraklar: 1 — sentabr–oktabr, 2 — noyabr–dekabr, 3 — yanvar–mart, 4 — aprel–may.
 */
export function getQuarter(iso) {
  const month = parseISODate(iso).getMonth();
  if (month === 8 || month === 9) return 1;
  if (month === 10 || month === 11) return 2;
  if (month <= 2) return 3;
  return 4;
}

/** Chorakning birinchi va oxirgi kuni (o‘quv yili ichida). */
export function quarterRange(quarter, schoolYear) {
  const { startYear: a, endYear: b } = schoolYear;
  return {
    1: { start: `${a}-09-01`, end: `${a}-10-31` },
    2: { start: `${a}-11-01`, end: `${a}-12-31` },
    3: { start: `${b}-01-01`, end: `${b}-03-31` },
    4: { start: `${b}-04-01`, end: `${b}-08-31` },
  }[quarter];
}

export function getSchoolYear(ref = new Date()) {
  const startYear = ref.getMonth() >= 8 ? ref.getFullYear() : ref.getFullYear() - 1;
  return { startYear, endYear: startYear + 1, start: `${startYear}-09-01`, end: `${startYear + 1}-08-31` };
}

export function isInSchoolYear(iso, schoolYear) {
  return iso >= schoolYear.start && iso <= schoolYear.end;
}

/** Kun vaqtiga qarab salomlashish kaliti: greeting.morning va h.k. */
export function greetingKey(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'night';
  if (h < 12) return 'morning';
  if (h < 18) return 'day';
  return 'evening';
}
