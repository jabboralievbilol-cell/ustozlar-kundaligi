export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function fullName(student) {
  if (!student) return '';
  return `${student.lastName} ${student.firstName}`.trim();
}

export function initials(first = '', last = '') {
  return `${(last[0] || '').toUpperCase()}${(first[0] || '').toUpperCase()}` || '?';
}

const collator = new Intl.Collator('uz', { sensitivity: 'base' });
export const compareText = (a, b) => collator.compare(a, b);

export function sortStudents(students) {
  return [...students].sort(
    (a, b) => compareText(a.lastName, b.lastName) || compareText(a.firstName, b.firstName),
  );
}

/** "5-A", "10-B" kabi nomlarni raqam bo‘yicha to‘g‘ri tartiblaydi. */
export function sortClasses(classes) {
  return [...classes].sort((a, b) => {
    const na = parseInt(a.name, 10);
    const nb = parseInt(b.name, 10);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
    return compareText(a.name, b.name);
  });
}

export function percent(part, total) {
  return total ? (part / total) * 100 : null;
}

export function formatPercent(value, digits = 1) {
  if (value == null) return '—';
  return `${Number.isInteger(value) ? value : value.toFixed(digits)}%`;
}

export function formatNumber(value) {
  return new Intl.NumberFormat('ru-RU').format(value);
}

export function attendanceKey(classId, date) {
  return `${classId}__${date}`;
}

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-orange-100 text-orange-700',
  'bg-violet-100 text-violet-700',
  'bg-sky-100 text-sky-700',
  'bg-rose-100 text-rose-700',
  'bg-teal-100 text-teal-700',
  'bg-amber-100 text-amber-800',
];

export function hashString(value = '') {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function avatarTone(seed) {
  return AVATAR_TONES[hashString(seed) % AVATAR_TONES.length];
}

const CLASS_GRADIENTS = [
  'from-blue-500 to-blue-700 shadow-blue-600/25',
  'from-emerald-500 to-emerald-700 shadow-emerald-600/25',
  'from-orange-400 to-orange-600 shadow-orange-500/25',
  'from-indigo-500 to-indigo-700 shadow-indigo-600/25',
  'from-sky-500 to-sky-700 shadow-sky-600/25',
  'from-teal-500 to-teal-700 shadow-teal-600/25',
  'from-amber-400 to-amber-600 shadow-amber-500/25',
];

/** Sinf rangi sinf darajasiga bog‘liq: 5-A va 5-B bir xil rangda, 6-sinflar boshqa rangda. */
export function classGradient(className = '') {
  const level = parseInt(className, 10);
  const index = Number.isNaN(level) ? hashString(className) : level + 2;
  return CLASS_GRADIENTS[index % CLASS_GRADIENTS.length];
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
