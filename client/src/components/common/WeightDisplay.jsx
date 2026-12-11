import { formatWeight } from '@/utils/format';
import { cn } from '@/lib/utils';

export function WeightDisplay({ value, unit = 'kg', className }) {
  return (
    <span className={cn('tabular-nums whitespace-nowrap', className)}>
      {formatWeight(value, unit)}
    </span>
  );
}
