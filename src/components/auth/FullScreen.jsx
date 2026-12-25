import { GraduationCap } from 'lucide-react';
import { cn } from '../../utils/helpers';

/** Butun ekranli holat: yuklanish, xato yoki birinchi sozlash. */
export default function FullScreen({ title, description, loading = false, wide = false, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-100/60 p-4">
      <div className={cn('w-full text-center', wide ? 'max-w-3xl' : 'max-w-md')}>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-linear-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/30">
          <GraduationCap className={cn('h-7 w-7', loading && 'animate-pulse')} />
        </span>
        <h1 className="mt-5 text-xl font-bold text-slate-900" role={loading ? 'status' : undefined}>
          {title}
        </h1>
        {description && <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500">{description}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}
