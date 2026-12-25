import App from './App.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CloudWorkspace from './components/auth/CloudWorkspace.jsx';
import FullScreen from './components/auth/FullScreen.jsx';
import { DataProvider } from './context/DataContext.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { useI18n } from './context/LanguageContext.jsx';
import { isCloudConfigured } from './lib/supabase';

/** Kirilgan — Supabase’dagi jurnal, kirilmagan — login sahifasi. */
export default function AppGate() {
  const { user } = useAuth();
  const { t } = useI18n();

  // .env to‘ldirilmagan bo‘lsa ilova faqat localStorage bilan ishlaydi
  if (!isCloudConfigured) {
    return (
      <DataProvider>
        <App />
      </DataProvider>
    );
  }
  if (user === undefined) return <FullScreen loading title={t('cloud.loading')} />;
  if (!user) return <AuthPage />;
  return (
    <CloudWorkspace key={user.id} user={user}>
      <App />
    </CloudWorkspace>
  );
}
