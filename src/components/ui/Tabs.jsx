import { cn } from '../../utils/helpers';

/** Segmentli tanlagich: [{ value, label, icon }] */
export default function Tabs({ items, value, onChange, size = 'md', className }) {
  return (
    <div className={cn('inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1 scrollbar-thin', className)} role="tablist">
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-all duration-150',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
              active ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/70' : 'text-slate-500 hover:text-slate-800',
            )}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
