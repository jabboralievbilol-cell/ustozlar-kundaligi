import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, SearchX } from 'lucide-react';
import { useI18n } from '../context/LanguageContext';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';

export default function NotFound() {
  const { t } = useI18n();
  const navigate = useNavigate();
  return (
    <Card className="mx-auto mt-10 max-w-lg p-10 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-blue-600">
        <SearchX className="h-8 w-8" />
      </span>
      <p className="mt-6 text-5xl font-bold tracking-tight text-slate-900">404</p>
      <h1 className="mt-2 text-lg font-semibold text-slate-800">{t('notFound.title')}</h1>
      <p className="mt-1 text-sm text-slate-500">{t('notFound.description')}</p>
      <Button className="mt-6" icon={LayoutDashboard} onClick={() => navigate('/')}>
        {t('notFound.back')}
      </Button>
    </Card>
  );
}
