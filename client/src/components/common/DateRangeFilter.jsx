import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { DATE_PRESET_OPTIONS } from '@/utils/format';
import { cn } from '@/lib/utils';

export function DateRangeFilter({
  datePreset = 'all_time',
  startDate = '',
  endDate = '',
  onPresetChange,
  onStartDateChange,
  onEndDateChange,
  className,
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <Select
        value={datePreset}
        onChange={(e) => onPresetChange?.(e.target.value)}
        aria-label="Date range preset"
        className="w-full sm:w-40"
      >
        {DATE_PRESET_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      {datePreset === 'custom' && (
        <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:items-center gap-2">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange?.(e.target.value)}
            aria-label="Start date"
            className="w-full sm:w-36"
          />
          <span className="hidden sm:inline text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange?.(e.target.value)}
            aria-label="End date"
            className="w-full sm:w-36"
          />
        </div>
      )}
    </div>
  );
}
