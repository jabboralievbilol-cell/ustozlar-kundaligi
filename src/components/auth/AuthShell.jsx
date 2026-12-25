import { GraduationCap } from 'lucide-react';
import school from '../../assets/maktab.webp';
import LanguageSwitcher from '../layout/LanguageSwitcher';

/** Kirish sahifalarining ko‘rinishi: orqada maktab rasmi, ustida oq karta. */
export default function AuthShell({ icon: Icon = GraduationCap, title, description, children }) {
  return (
    <div className="relative isolate min-h-dvh">
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-navy-900">
        <img src={school} alt="" className="h-full w-full animate-photo object-cover object-[50%_30%] motion-reduce:animate-none" />
        <div className="absolute inset-0 bg-navy-950/30" />
      </div>

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-4 sm:p-6">
        <span className="flex h-10 items-center gap-2 rounded-xl bg-white/95 px-3 text-sm font-bold text-navy-900 shadow-lg shadow-navy-950/15">
          <GraduationCap className="h-5 w-5 text-blue-600" />
          Ustozlar Kundaligi
        </span>
        <LanguageSwitcher />
      </header>

      <main className="flex min-h-dvh items-center justify-center px-4 pt-20 pb-8 sm:py-16">
        <section className="w-full max-w-[420px] animate-scale-in rounded-3xl bg-white p-6 shadow-2xl ring-1 shadow-navy-950/40 ring-white/60 sm:p-8">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-blue-600">
            <Icon className="h-8 w-8" />
          </span>
          <h1 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-center text-sm text-slate-500">{description}</p>
          <div className="mt-6">{children}</div>
        </section>
      </main>
    </div>
  );
}
