import { formatINR } from '@/utils/format';
import { cn } from '@/lib/utils';

const TONE_CLASSES = {
  neutral: 'text-slate-900',
  positive: 'text-emerald-700',
  negative: 'text-red-700',
  warning: 'text-amber-700',
  muted: 'text-slate-600',
};

/**
 * Formats and displays INR monetary values with consistent tabular alignment.
 * tone="auto" colors > 0 green and < 0 red.
 */
export function AmountDisplay({
  value,
  tone = 'neutral',
  className,
  showSign = false,
}) {
  const num = Number(value);
  const safeNum = Number.isFinite(num) ? num : 0;

  let resolvedTone = tone;
  if (tone === 'auto') {
    if (safeNum > 0) resolvedTone = 'positive';
    else if (safeNum < 0) resolvedTone = 'negative';
    else resolvedTone = 'neutral';
  }

  const formatted = formatINR(Math.abs(safeNum));
  const prefix = safeNum < 0 ? '-' : showSign && safeNum > 0 ? '+' : '';

  return (
    <span
      className={cn(
        'tabular-nums font-medium whitespace-nowrap',
        TONE_CLASSES[resolvedTone] || TONE_CLASSES.neutral,
        className
      )}
    >
      {prefix}
      {formatted}
    </span>
  );
}
