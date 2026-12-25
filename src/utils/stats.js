import { average } from './grades';

/** Har bir o‘quvchi bo‘yicha keldi/jami davomat soni. */
export function studentAttendanceStats(attendance) {
  const map = new Map();
  for (const record of Object.values(attendance)) {
    for (const [studentId, status] of Object.entries(record.records)) {
      const entry = map.get(studentId) || { present: 0, absent: 0, total: 0 };
      entry.total += 1;
      if (status === 'present') entry.present += 1;
      else entry.absent += 1;
      map.set(studentId, entry);
    }
  }
  return map;
}

/** Bitta davomat yozuvi bo‘yicha natija. */
export function summarizeRecord(record) {
  let present = 0;
  let total = 0;
  for (const status of Object.values(record.records)) {
    total += 1;
    if (status === 'present') present += 1;
  }
  return { present, absent: total - present, total, pct: total ? (present / total) * 100 : 0 };
}

/** Baholarni o‘quvchi bo‘yicha guruhlaydi. */
export function groupGradesByStudent(grades) {
  const map = new Map();
  for (const g of grades) {
    if (!map.has(g.studentId)) map.set(g.studentId, []);
    map.get(g.studentId).push(g);
  }
  return map;
}

export function studentAverages(grades) {
  const sums = new Map();
  for (const g of grades) {
    const entry = sums.get(g.studentId) || { sum: 0, count: 0 };
    entry.sum += g.value;
    entry.count += 1;
    sums.set(g.studentId, entry);
  }
  const result = new Map();
  for (const [id, { sum, count }] of sums) result.set(id, { avg: sum / count, count });
  return result;
}

export function averageOf(grades) {
  return average(grades.map((g) => g.value));
}
