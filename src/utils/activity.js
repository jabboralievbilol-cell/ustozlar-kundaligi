import { CalendarCheck, PenLine, School, Settings, Trash2, UserPlus, UserRound } from 'lucide-react';

export const ACTIVITY_STYLES = {
  attendance: { icon: CalendarCheck, tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
  grade: { icon: PenLine, tone: 'bg-blue-50 text-blue-600 ring-blue-100' },
  class: { icon: School, tone: 'bg-orange-50 text-orange-600 ring-orange-100' },
  student: { icon: UserPlus, tone: 'bg-violet-50 text-violet-600 ring-violet-100' },
  profile: { icon: UserRound, tone: 'bg-sky-50 text-sky-600 ring-sky-100' },
  delete: { icon: Trash2, tone: 'bg-red-50 text-red-600 ring-red-100' },
  system: { icon: Settings, tone: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

/** Faoliyat yozuvini tanlangan tildagi sarlavha va izohga aylantiradi. */
export function describeActivity(activity, { t, formatDate, subjectName }) {
  if (!activity.action) {
    // Eski formatdagi yozuvlar uchun
    return { title: activity.title || '', description: activity.description || '' };
  }
  const params = { ...activity.params };
  if (params.subject) params.subject = subjectName(params.subject);
  if (params.date) params.date = formatDate(params.date);
  return {
    title: t(`activity.${activity.action}.title`, params),
    description: t(`activity.${activity.action}.description`, params),
  };
}
