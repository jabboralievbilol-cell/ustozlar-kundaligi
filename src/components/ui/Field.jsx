import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/helpers';

const control =
  'w-full rounded-xl border bg-white text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400';
const normal = 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/15';
const invalid = 'border-red-300 focus:border-red-500 focus:ring-red-500/15';

export function Label({ children, htmlFor, required }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
      {children}
      {required && <span className="ml-0.5 text-red-500">*</span>}
    </label>
  );
}

export function FieldError({ children }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs font-medium text-red-600">{children}</p>;
}

export function Input({ label, id, error, icon: Icon, required, className, wrapperClassName, ...props }) {
  return (
    <div className={wrapperClassName}>
      {label && (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      )}
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />}
        <input id={id} className={cn(control, error ? invalid : normal, 'h-10', Icon ? 'pr-3.5 pl-10' : 'px-3.5', className)} {...props} />
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}

export function Textarea({ label, id, error, required, className, wrapperClassName, ...props }) {
  return (
    <div className={wrapperClassName}>
      {label && (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      )}
      <textarea id={id} className={cn(control, error ? invalid : normal, 'min-h-24 px-3.5 py-2.5', className)} {...props} />
      <FieldError>{error}</FieldError>
    </div>
  );
}

export function Select({ label, id, error, icon: Icon, required, className, wrapperClassName, children, ...props }) {
  return (
    <div className={wrapperClassName}>
      {label && (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      )}
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />}
        <select
          id={id}
          className={cn(control, error ? invalid : normal, 'h-10 appearance-none pr-10', Icon ? 'pl-10' : 'pl-3.5', 'cursor-pointer', className)}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
