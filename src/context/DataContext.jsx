import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { createDemoData, createEmptyData } from '../data/demoData';
import { STORAGE_KEYS } from '../data/constants';
import { attendanceKey, fullName, uid } from '../utils/helpers';

const DataContext = createContext(null);

// Demo ma’lumot faqat localStorage bo‘sh bo‘lganda va faqat bir marta yaratiladi.
let demoCache = null;
const demo = () => {
  if (!demoCache) demoCache = createDemoData();
  return demoCache;
};

const MAX_ACTIVITIES = 50;
const GROUP_WINDOW = 15 * 60 * 1000;

/**
 * Faoliyat yozuvi: { id, type, action, params, time }.
 * Matn saqlanmaydi — u tanlangan tilda activity.<action> kaliti orqali ko‘rsatiladi.
 */
export function DataProvider({ initial = null, sync = null, children }) {
  // sync berilmagan bo‘lsa — hammasi localStorage da; berilgan bo‘lsa — boshlang‘ich holat Supabase’dan keladi
  const local = !sync;
  const [classes, setClasses] = useLocalStorage(STORAGE_KEYS.classes, () => (local ? demo() : initial).classes, local);
  const [students, setStudents] = useLocalStorage(STORAGE_KEYS.students, () => (local ? demo() : initial).students, local);
  const [grades, setGrades] = useLocalStorage(STORAGE_KEYS.grades, () => (local ? demo() : initial).grades, local);
  const [attendance, setAttendance] = useLocalStorage(STORAGE_KEYS.attendance, () => (local ? demo() : initial).attendance, local);
  const [activities, setActivities] = useLocalStorage(STORAGE_KEYS.activities, () => (local ? demo() : initial).activities, local);
  const [profile, setProfile] = useLocalStorage(STORAGE_KEYS.profile, () => (local ? demo() : initial).profile, local);

  /* ---------------- Supabase bilan sinxronlash ---------------- */

  const lastSynced = useRef(initial);
  useEffect(() => {
    if (!sync) return;
    const current = { classes, students, grades, attendance, activities, profile };
    sync.enqueueDiff(lastSynced.current, current);
    lastSynced.current = current;
  }, [sync, classes, students, grades, attendance, activities, profile]);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  /* ---------------- Faoliyatlar ---------------- */

  const logActivity = useCallback(
    (type, action, params = {}) => {
      const entry = { id: uid('act'), type, action, params, time: Date.now() };
      setActivities((prev) => [entry, ...prev].slice(0, MAX_ACTIVITIES));
    },
    [setActivities],
  );

  /* ---------------- Sinflar ---------------- */

  /** Profildagi ism «Familiya Ism» ko‘rinishida: yangi sinfning rahbari sifatida yoziladi. */
  const teacherName = `${profile.lastName || ''} ${profile.firstName || ''}`.trim();

  /** Yangi sinf ustozning o‘ziga biriktiriladi: rahbari — ustoz, profilda «Dars beraman». */
  const addClass = useCallback(
    ({ name, leader = teacherName, room = '' }) => {
      const cls = { id: uid('cls'), name: name.trim(), leader: leader.trim(), room: room.trim(), createdAt: Date.now() };
      setClasses((prev) => [...prev, cls]);
      setProfile((prev) => ({ ...prev, classIds: [...(prev.classIds || []), cls.id] }));
      logActivity('class', 'classAdded', { className: cls.name });
      return cls;
    },
    [teacherName, setClasses, setProfile, logActivity],
  );

  const updateClass = useCallback(
    (id, { name, leader = '', room = '' }) => {
      const old = classMap.get(id);
      const clean = { name: name.trim(), leader: leader.trim(), room: room.trim() };
      setClasses((prev) => prev.map((c) => (c.id === id ? { ...c, ...clean } : c)));
      if (old && old.name !== clean.name) logActivity('class', 'classRenamed', { from: old.name, to: clean.name });
      else logActivity('class', 'classUpdated', { className: clean.name });
    },
    [classMap, setClasses, logActivity],
  );

  const deleteClass = useCallback(
    (id) => {
      const cls = classMap.get(id);
      if (!cls) return;
      const removedIds = new Set(students.filter((s) => s.classId === id).map((s) => s.id));
      setClasses((prev) => prev.filter((c) => c.id !== id));
      setStudents((prev) => prev.filter((s) => s.classId !== id));
      setGrades((prev) => prev.filter((g) => !removedIds.has(g.studentId)));
      setAttendance((prev) => Object.fromEntries(Object.entries(prev).filter(([, rec]) => rec.classId !== id)));
      setProfile((prev) => ({ ...prev, classIds: (prev.classIds || []).filter((cid) => cid !== id) }));
      logActivity('delete', 'classDeleted', { className: cls.name, count: removedIds.size });
    },
    [classMap, students, setClasses, setStudents, setGrades, setAttendance, setProfile, logActivity],
  );

  /* ---------------- O‘quvchilar ---------------- */

  const addStudent = useCallback(
    (data) => {
      const student = {
        id: uid('st'),
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        classId: data.classId,
        gender: data.gender || 'male',
        parentPhone: (data.parentPhone || '').trim(),
        createdAt: Date.now(),
      };
      setStudents((prev) => [...prev, student]);
      logActivity('student', 'studentAdded', { student: fullName(student), className: classMap.get(student.classId)?.name ?? data.className ?? '' });
      return student;
    },
    [classMap, setStudents, logActivity],
  );

  const updateStudent = useCallback(
    (id, data) => {
      const clean = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        classId: data.classId,
        gender: data.gender,
        parentPhone: (data.parentPhone || '').trim(),
      };
      setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...clean } : s)));
      logActivity('student', 'studentUpdated', { student: fullName(clean) });
    },
    [setStudents, logActivity],
  );

  const deleteStudent = useCallback(
    (id) => {
      const student = studentMap.get(id);
      if (!student) return;
      setStudents((prev) => prev.filter((s) => s.id !== id));
      setGrades((prev) => prev.filter((g) => g.studentId !== id));
      setAttendance((prev) => {
        const next = {};
        for (const [key, rec] of Object.entries(prev)) {
          if (id in rec.records) {
            const records = { ...rec.records };
            delete records[id];
            next[key] = { ...rec, records };
          } else {
            next[key] = rec;
          }
        }
        return next;
      });
      logActivity('delete', 'studentDeleted', { student: fullName(student) });
    },
    [studentMap, setStudents, setGrades, setAttendance, logActivity],
  );

  /* ---------------- Davomat ---------------- */

  const saveAttendance = useCallback(
    (classId, date, records) => {
      const key = attendanceKey(classId, date);
      setAttendance((prev) => ({ ...prev, [key]: { classId, date, records, savedAt: Date.now() } }));
      const values = Object.values(records);
      logActivity('attendance', 'attendanceSaved', {
        className: classMap.get(classId)?.name ?? '',
        total: values.length,
        present: values.filter((v) => v === 'present').length,
        date,
      });
    },
    [classMap, setAttendance, logActivity],
  );

  /* ---------------- Baholar ---------------- */

  /** Bir sinf/fan bo‘yicha ketma-ket qo‘yilgan baholar bitta faoliyatga birlashtiriladi. */
  const logGrade = useCallback(
    (student, subject, value, added) => {
      const className = classMap.get(student.classId)?.name ?? '';
      const groupKey = `${student.classId}|${subject}`;
      const now = Date.now();
      setActivities((prev) => {
        const top = prev[0];
        if (top && top.groupKey === groupKey && now - top.time < GROUP_WINDOW) {
          const count = (top.params.count || 1) + added;
          const merged = { ...top, action: 'gradesGiven', time: now, params: { ...top.params, count, student: fullName(student), value } };
          return [merged, ...prev.slice(1)];
        }
        const entry = {
          id: uid('act'),
          type: 'grade',
          action: added > 1 ? 'gradesGiven' : 'gradeGiven',
          groupKey,
          time: now,
          params: { className, subject, count: added, student: fullName(student), value },
        };
        return [entry, ...prev].slice(0, MAX_ACTIVITIES);
      });
    },
    [classMap, setActivities],
  );

  /** Baholash sahifasidagi hali saqlanmagan baholar: boshqa sahifaga o‘tib qaytganda ham turadi. */
  const gradeDraft = useRef(null);

  /**
   * Baholarni saqlaydi: values — { [o‘quvchi id]: baho }. Nechta baho saqlanganini qaytaradi.
   * Bir o‘quvchiga bir fan bo‘yicha bir kunda bitta baho. Saqlangan baho o‘zgartirilmaydi va o‘chirilmaydi.
   */
  const saveGrades = useCallback(
    ({ subject, date, values }) => {
      const taken = new Set(grades.filter((g) => g.subject === subject && g.date === date).map((g) => g.studentId));
      const added = Object.entries(values)
        .filter(([studentId]) => studentMap.has(studentId) && !taken.has(studentId))
        .map(([studentId, value]) => ({ id: uid('g'), studentId, subject, date, value, createdAt: Date.now() }));
      if (added.length === 0) return 0;
      setGrades((prev) => [...prev, ...added]);
      const last = added[added.length - 1];
      logGrade(studentMap.get(last.studentId), subject, last.value, added.length);
      return added.length;
    },
    [grades, studentMap, setGrades, logGrade],
  );

  /* ---------------- Profil va sozlamalar ---------------- */

  const updateProfile = useCallback(
    (patch) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      logActivity('profile', 'profileUpdated');
    },
    [setProfile, logActivity],
  );

  const applyDataset = useCallback(
    (dataset) => {
      setClasses(dataset.classes);
      setStudents(dataset.students);
      setGrades(dataset.grades);
      setAttendance(dataset.attendance);
      setActivities(dataset.activities);
      setProfile(dataset.profile);
    },
    [setClasses, setStudents, setGrades, setAttendance, setActivities, setProfile],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createDemoData();
    applyDataset({
      ...fresh,
      activities: [{ id: uid('act'), type: 'system', action: 'demoReset', params: {}, time: Date.now() }, ...fresh.activities],
    });
  }, [applyDataset]);

  const clearAllData = useCallback(() => {
    const empty = createEmptyData();
    applyDataset({
      ...empty,
      profile: { ...empty.profile, firstName: profile.firstName, lastName: profile.lastName, subject: profile.subject },
      activities: [{ id: uid('act'), type: 'system', action: 'dataCleared', params: {}, time: Date.now() }],
    });
  }, [applyDataset, profile]);

  const value = useMemo(
    () => ({
      sync,
      classes,
      students,
      grades,
      attendance,
      activities,
      profile,
      classMap,
      studentMap,
      teacherName,
      addClass,
      updateClass,
      deleteClass,
      addStudent,
      updateStudent,
      deleteStudent,
      saveAttendance,
      saveGrades,
      gradeDraft,
      updateProfile,
      resetDemoData,
      clearAllData,
    }),
    [
      sync, classes, students, grades, attendance, activities, profile, classMap, studentMap, teacherName,
      addClass, updateClass, deleteClass, addStudent, updateStudent, deleteStudent,
      saveAttendance, saveGrades, updateProfile, resetDemoData, clearAllData,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData faqat DataProvider ichida ishlatiladi');
  return ctx;
}
