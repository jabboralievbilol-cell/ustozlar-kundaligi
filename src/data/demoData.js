import { SUBJECTS } from './constants';
import { addDays, getSchoolYear, parseISODate, toISODate } from '../utils/date';
import { roundGrade } from '../utils/grades';
import { attendanceKey } from '../utils/helpers';

const MALE_NAMES = [
  'Azizbek', 'Jasurbek', 'Sardor', 'Doniyor', 'Behruz', 'Javohir', 'Otabek', 'Shohruh',
  'Islom', 'Abdulloh', 'Bekzod', 'Sherzod', 'Ulug‘bek', 'Firdavs', 'Asadbek', 'Ibrohim',
  'Temur', 'Akmal', 'Diyorbek', 'Samandar', 'Muhammadali', 'Ozodbek', 'Kamron', 'Nodirbek',
];

const FEMALE_NAMES = [
  'Madina', 'Malika', 'Sevara', 'Dilnoza', 'Nilufar', 'Zarina', 'Shahzoda', 'Gulnoza',
  'Kamola', 'Mohinur', 'Sabina', 'Muslima', 'Odina', 'Ruxshona', 'Laylo', 'Feruza',
  'Nigora', 'Hilola', 'Mubina', 'Diyora', 'Sarvinoz', 'Maftuna', 'Komila', 'Zuhra',
];

const SURNAMES = [
  'Karimov', 'Rahimov', 'Tursunov', 'Aliyev', 'Yusupov', 'Ergashev', 'Qodirov', 'Nazarov',
  'Abdullayev', 'Xolmatov', 'Saidov', 'Mirzayev', 'Ismoilov', 'Usmonov', 'Sobirov', 'Hamidov',
  'Jo‘rayev', 'Normatov', 'Sharipov', 'Umarov', 'Rustamov', 'Hasanov', 'Yo‘ldoshev', 'Olimov',
  'Sultonov', 'Mahmudov', 'Valiyev', 'To‘xtayev',
];

const CLASS_DEFS = [
  { id: 'cls_5a', name: '5-A', leader: 'Rahimova Dilshoda', room: '204', size: 25, grade: 5 },
  { id: 'cls_6b', name: '6-B', leader: 'Toshmatov Akbar', room: '207', size: 24, grade: 6 },
  { id: 'cls_7a', name: '7-A', leader: 'Yusupova Nodira', room: '301', size: 23, grade: 7 },
  { id: 'cls_8v', name: '8-V', leader: 'Ergashev Bahodir', room: '305', size: 26, grade: 8 },
  { id: 'cls_9a', name: '9-A', leader: 'Sobirova Gulchehra', room: '312', size: 22, grade: 9 },
];

/** Har safar bir xil demo ma’lumot chiqishi uchun oddiy seed’li tasodifiy generator. */
function createRandom(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDemoData(now = new Date()) {
  const rand = createRandom(20260902);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const today = toISODate(now);
  const schoolYear = getSchoolYear(now);
  const createdAt = parseISODate(schoolYear.start).getTime();

  // Sinflar
  const classes = CLASS_DEFS.map(({ id, name, leader, room }) => ({ id, name, leader, room, createdAt }));

  // O‘quvchilar
  const students = [];
  const profiles = new Map(); // demo baho/davomat uchun yashirin ko‘rsatkichlar
  let counter = 1;
  for (const def of CLASS_DEFS) {
    const used = new Set();
    for (let i = 0; i < def.size; i += 1) {
      const gender = rand() < 0.5 ? 'male' : 'female';
      let firstName;
      let lastName;
      do {
        firstName = pick(gender === 'male' ? MALE_NAMES : FEMALE_NAMES);
        const surname = pick(SURNAMES);
        lastName = gender === 'male' ? surname : `${surname}a`;
      } while (used.has(`${lastName} ${firstName}`));
      used.add(`${lastName} ${firstName}`);

      const id = `st_${String(counter).padStart(3, '0')}`;
      counter += 1;

      students.push({
        id,
        firstName,
        lastName,
        classId: def.id,
        gender,
        parentPhone: `+998 ${pick(['90', '91', '93', '94', '97', '99', '33', '88'])} ${100 + Math.floor(rand() * 900)} ${String(Math.floor(rand() * 100)).padStart(2, '0')} ${String(Math.floor(rand() * 100)).padStart(2, '0')}`,
        createdAt,
      });
      profiles.set(id, {
        ability: 3.05 + rand() * 1.95,
        reliability: rand() < 0.12 ? 0.78 + rand() * 0.1 : 0.92 + rand() * 0.08,
        subjectSkew: Object.fromEntries(SUBJECTS.map((s) => [s, (rand() - 0.5) * 0.9])),
      });
    }
  }

  // Dars kunlari (dushanba–shanba), o‘quv yili boshidan bugungacha (ko‘pi bilan ~110 kun)
  const start = new Date(Math.max(parseISODate(schoolYear.start).getTime(), addDays(now, -110).getTime()));
  const schoolDays = [];
  for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); toISODate(d) <= today; d = addDays(d, 1)) {
    if (d.getDay() !== 0 || toISODate(d) === today) schoolDays.push(toISODate(d));
  }

  // Baholar
  const grades = [];
  let gradeCounter = 1;
  for (const student of students) {
    const p = profiles.get(student.id);
    for (const subject of SUBJECTS) {
      for (const date of schoolDays) {
        if (date === today || rand() >= 0.1) continue;
        const raw = p.ability + p.subjectSkew[subject] + (rand() - 0.5) * 1.8;
        grades.push({
          id: `g_${gradeCounter.toString(36)}`,
          studentId: student.id,
          subject,
          value: roundGrade(raw * 2),
          date,
          createdAt: parseISODate(date).getTime() + 10 * 3600000,
        });
        gradeCounter += 1;
      }
    }
  }

  // Davomat: oxirgi 24 dars kuni, bugun ham kiradi
  const attendance = {};
  for (const date of schoolDays.slice(-24)) {
    for (const cls of classes) {
      const records = {};
      for (const student of students.filter((s) => s.classId === cls.id)) {
        records[student.id] = rand() < profiles.get(student.id).reliability ? 'present' : 'absent';
      }
      const savedAt = parseISODate(date).getTime() + (8 * 60 + 20 + Math.floor(rand() * 40)) * 60000;
      attendance[attendanceKey(cls.id, date)] = { classId: cls.id, date, records, savedAt: Math.min(savedAt, now.getTime()) };
    }
  }

  // So‘nggi faoliyatlar (matnlar tarjima fayllaridan olinadi: activity.<action>)
  const minutesAgo = (m) => now.getTime() - m * 60000;
  const nameOf = (s) => `${s.lastName} ${s.firstName}`;
  const todayCounts = (cls) => {
    const values = Object.values(attendance[attendanceKey(cls.id, today)].records);
    return { total: values.length, present: values.filter((v) => v === 'present').length };
  };
  const activities = [
    { id: 'act_1', type: 'attendance', action: 'attendanceSaved', params: { className: classes[0].name, date: today, ...todayCounts(classes[0]) }, time: minutesAgo(14) },
    { id: 'act_2', type: 'grade', action: 'gradesGiven', params: { className: classes[3].name, subject: 'math', count: 6, student: nameOf(students[80]), value: 10 }, time: minutesAgo(48) },
    { id: 'act_3', type: 'attendance', action: 'attendanceSaved', params: { className: classes[1].name, date: today, ...todayCounts(classes[1]) }, time: minutesAgo(95) },
    { id: 'act_4', type: 'student', action: 'studentAdded', params: { student: nameOf(students[40]), className: classes[1].name }, time: minutesAgo(60 * 5) },
    { id: 'act_5', type: 'grade', action: 'gradesGiven', params: { className: classes[2].name, subject: 'math', count: 9, student: nameOf(students[55]), value: 8 }, time: minutesAgo(60 * 26) },
    { id: 'act_6', type: 'class', action: 'classUpdated', params: { className: classes[4].name }, time: minutesAgo(60 * 50) },
    { id: 'act_7', type: 'profile', action: 'profileUpdated', params: {}, time: minutesAgo(60 * 74) },
  ];

  const profile = {
    firstName: 'Dilshoda',
    lastName: 'Rahimova',
    subject: 'math',
    classIds: classes.map((c) => c.id),
    phone: '+998 90 123 45 67',
    email: 'd.rahimova@example.com',
    school: '110-sonli umumiy o‘rta ta’lim maktabi',
    experience: 12,
    category: 'highest',
    bio: 'Matematika fanidan 12 yillik tajribaga ega o‘qituvchi. O‘quvchilarda mantiqiy fikrlashni rivojlantirish va olimpiadalarga tayyorlash bilan shug‘ullanadi.',
  };

  return { classes, students, grades, attendance, activities, profile };
}

export function createEmptyData() {
  return {
    classes: [],
    students: [],
    grades: [],
    attendance: {},
    activities: [],
    profile: {
      firstName: 'Ustoz',
      lastName: '',
      subject: '', // ustoz o‘zi tanlaydi
      classIds: [],
      phone: '',
      email: '',
      school: '',
      experience: 0,
      category: 'specialist',
      bio: '',
    },
  };
}
