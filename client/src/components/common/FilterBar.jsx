import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchInput } from './SearchInput';
import { DateRangeFilter } from './DateRangeFilter';
import { cn } from '@/lib/utils';

export function FilterBar({
  search = '',
  onSearchChange,
  searchPlaceholder = '',
  datePreset = 'all_time',
  startDate = '',
  endDate = '',
  onDatePresetChange,
  onStartDateChange,
  onEndDateChange,
  onReset,
  hasActiveFilters = false,
  children,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border bg-card p-3 sm:p-4',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        {onSearchChange && (
          <SearchInput
            value={search}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        )}

        {onDatePresetChange && (
          <DateRangeFilter
            datePreset={datePreset}
            startDate={startDate}
            endDate={endDate}
            onPresetChange={onDatePresetChange}
            onStartDateChange={onStartDateChange}
            onEndDateChange={onEndDateChange}
          />
        )}

        {children}

        {onReset && hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        )}
      </div>
    </div>
  );
}
