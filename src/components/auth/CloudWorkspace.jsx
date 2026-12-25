import { useCallback, useEffect, useState } from 'react';
import { BookOpen, HardDriveUpload, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataProvider } from '../../context/DataContext';
import { useI18n } from '../../context/LanguageContext';
import { createDemoData, createEmptyData } from '../../data/demoData';
import { STORAGE_KEYS } from '../../data/constants';
import { CloudSync, fetchAll, isMissingSchema } from '../../lib/cloud';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';
import FullScreen from './FullScreen';
import NameForm from './NameForm';

const NOTHING = { classes: [], students: [], grades: [], attendance: {}, activities: [], profile: null };

/** Supabase ulanishidan oldin shu brauzerda to‘plangan ma’lumotlar (bo‘lsa). */
function readLocalData() {
  try {
    const read = (key) => JSON.parse(window.localStorage.getItem(key));
    const data = Object.fromEntries(Object.keys(NOTHING).map((slice) => [slice, read(STORAGE_KEYS[slice])]));
    const complete = data.students && data.grades && data.attendance && data.activities && data.profile;
    return data.classes?.length && complete ? data : null;
  } catch {
    return null;
  }
}

/** Jadvallar shu brauzerda oldin ko‘ringanmi? Ko‘ringan bo‘lsa, ularning yo‘qligi vaqtinchalik — yangi jurnal boshlanmaydi. */
function wasCloudReady() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.cloudReady) === '1';
  } catch {
    return false;
  }
}

function markCloudReady() {
  try {
    window.localStorage.setItem(STORAGE_KEYS.cloudReady, '1');
  } catch {
    /* xotira yopiq bo‘lsa ham jurnal ishlayveradi */
  }
}

// Shu vaqtgacha ochilgan hisoblarga fan o‘zi «math» qilib yozilgan edi
const SUBJECT_DEFAULT_UNTIL = '2026-12-14T06:15:00Z';

/** Eski hisobdagi o‘zi qo‘yilgan «Matematika»ni bir marta olib tashlaydi. O‘zgargan profilni qaytaradi yoki null. */
function clearOldDefaultSubject(user, profile) {
  const old = user.created_at && new Date(user.created_at) < new Date(SUBJECT_DEFAULT_UNTIL);
  if (!profile || profile.subject !== 'math' || !old || user.user_metadata?.subject_reset) return null;
  // Belgi qo‘yiladi: keyin ustoz Matematikani o‘zi tanlasa, u boshqa o‘chirilmaydi
  supabase.auth.updateUser({ data: { subject_reset: true } }).catch(() => {});
  return { ...profile, subject: '' };
}

/** Server bir lahzaga javob bermasa, xato ko‘rsatishdan oldin yana 2 marta urinadi. */
async function fetchWithRetry(load) {
  for (const delay of [800, 2000, null]) {
    try {
      return await load();
    } catch (error) {
      if (delay === null || isMissingSchema(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  return null;
}

function Choice({ icon: Icon, title, description, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-1 items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg focus-visible:ring-4 focus-visible:ring-blue-500/30 focus-visible:outline-none sm:flex-col"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="mt-1 block text-sm text-slate-500">{description}</span>
      </span>
    </button>
  );
}

/** Ustozning jurnalini Supabase’dan yuklaydi va ilovaga uzatadi. */
export default function CloudWorkspace({ user, children }) {
  const { signOut } = useAuth();
  const { t } = useI18n();
  const [sync] = useState(() => new CloudSync(user.id));
  const [localData] = useState(readLocalData);
  const [state, setState] = useState({ phase: 'loading' });

  const load = useCallback(async () => {
    try {
      // Oldingi safar yuborilmay qolgan o‘zgarishlar avval yuboriladi
      if (sync.pending) await sync.flush();
      const data = await fetchWithRetry(() => fetchAll([...sync.outbox.values()]));
      markCloudReady();
      const profile = clearOldDefaultSubject(user, data.profile);
      if (profile) {
        sync.enqueueDiff(data, { ...data, profile });
        data.profile = profile;
      }
      return { phase: data.profile ? 'ready' : 'onboarding', data };
    } catch (error) {
      if (isMissingSchema(error) && !wasCloudReady()) {
        // Jadvallar hali yaratilmagan: ustoz to‘xtab qolmaydi, jurnal shu brauzerda ishlaydi
        // va jadvallar paydo bo‘lishi bilan Supabase’ga o‘zi yuboriladi
        const data = sync.restore();
        return { phase: data.profile ? 'ready' : 'onboarding', data };
      }
      console.warn('Jurnalni yuklab bo‘lmadi:', error);
      return { phase: isMissingSchema(error) ? 'schema' : 'error' };
    }
  }, [sync, user]);

  useEffect(() => {
    let active = true;
    load().then((next) => active && setState(next));
    const retry = () => {
      if (sync.pending) sync.flush().catch(() => {});
    };
    window.addEventListener('online', retry);
    return () => {
      active = false;
      sync.stop();
      window.removeEventListener('online', retry);
    };
  }, [load, sync]);

  const reload = () => {
    setState({ phase: 'loading' });
    load().then(setState);
  };

  /** Yangi hisob uchun boshlang‘ich jurnal. */
  const start = (source) => {
    const empty = createEmptyData();
    const base = { empty, demo: createDemoData(), local: localData }[source];
    const meta = user.user_metadata || {};
    const data = {
      ...base,
      profile: {
        ...(source === 'local' ? base.profile : empty.profile),
        subject: '', // yangi ustozda fan tanlanmagan, o‘zi profilida tanlaydi
        classIds: base.profile.classIds,
        firstName: meta.first_name || base.profile.firstName,
        lastName: meta.first_name ? meta.last_name || '' : base.profile.lastName,
        email: user.email || '',
      },
    };
    sync.enqueueDiff(NOTHING, data);
    setState({ phase: 'ready', data });
  };

  if (state.phase === 'loading') return <FullScreen loading title={t('cloud.loading')} />;

  if (state.phase === 'schema' || state.phase === 'error') {
    return (
      <FullScreen title={t(`cloud.${state.phase}Title`)} description={t(`cloud.${state.phase}Text`)}>
        <div className="flex flex-wrap justify-center gap-2">
          <Button icon={RotateCcw} onClick={reload}>
            {t('cloud.retry')}
          </Button>
          <Button variant="secondary" icon={LogOut} onClick={signOut}>
            {t('auth.signOut')}
          </Button>
        </div>
      </FullScreen>
    );
  }

  if (state.phase === 'onboarding') {
    // Avval ustozning ismi, keyin jurnal
    if (!user.user_metadata?.first_name) return <NameForm />;

    return (
      <FullScreen wide title={t('cloud.startTitle')} description={t('cloud.startText')}>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Choice icon={BookOpen} title={t('cloud.startEmpty')} description={t('cloud.startEmptyText')} onClick={() => start('empty')} />
          <Choice icon={Sparkles} title={t('cloud.startDemo')} description={t('cloud.startDemoText')} onClick={() => start('demo')} />
          {localData && <Choice icon={HardDriveUpload} title={t('cloud.startLocal')} description={t('cloud.startLocalText')} onClick={() => start('local')} />}
        </div>
      </FullScreen>
    );
  }

  return (
    <DataProvider initial={state.data} sync={sync}>
      {children}
    </DataProvider>
  );
}
