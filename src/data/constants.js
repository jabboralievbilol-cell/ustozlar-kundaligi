export const STORAGE_KEYS = {
  classes: 'ustozlar-kundaligi:classes',
  students: 'ustozlar-kundaligi:students',
  grades: 'ustozlar-kundaligi:grades',
  attendance: 'ustozlar-kundaligi:attendance',
  activities: 'ustozlar-kundaligi:activities',
  profile: 'ustozlar-kundaligi:profile',
  notificationsSeen: 'ustozlar-kundaligi:notifications-seen',
  language: 'ustozlar-kundaligi:language',
  knownTeacher: 'ustozlar-kundaligi:known-teacher',
  cloudReady: 'ustozlar-kundaligi:cloud-ready',
};

/** Fan identifikatorlari. Nomlari tarjima fayllarida: subjects.<id> */
export const SUBJECTS = ['math', 'native', 'english', 'physics', 'history', 'biology'];

/** O‘qituvchi toifalari. Nomlari: categories.<id> */
export const TEACHER_CATEGORIES = ['specialist', 'second', 'first', 'highest'];

export const QUARTERS = [1, 2, 3, 4];

export const GENDERS = ['male', 'female'];

export const LANGUAGES = [
  { code: 'uz', label: 'O‘zbekcha', short: 'UZ' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' },
];
