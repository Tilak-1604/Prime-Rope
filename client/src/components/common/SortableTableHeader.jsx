import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SortableTableHeader({
  label,
  field,
  sortBy,
  sortOrder = 'desc',
  onSort,
  align = 'left',
  className,
}) {
  const isActive = sortBy === field;

  const handleClick = () => {
    if (!onSort) return;
    const nextOrder = isActive && sortOrder === 'asc' ? 'desc' : 'asc';
    onSort(field, nextOrder);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Sort by ${label}`}
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-xs text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm',
        align === 'right' && 'ml-auto flex-row-reverse',
        isActive && 'text-slate-900',
        className
      )}
    >
      <span>{label}</span>
      {isActive ? (
        sortOrder === 'asc' ? (
          <ArrowUp className="h-3.5 w-3.5" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
      )}
    </button>
  );
}
