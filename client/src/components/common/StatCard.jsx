import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const TONE_ACCENTS = {
  default: 'border-slate-200',
  positive: 'border-l-4 border-l-emerald-600 border-slate-200',
  warning: 'border-l-4 border-l-amber-500 border-slate-200',
  danger: 'border-l-4 border-l-red-600 border-slate-200',
};

const ICON_BG = {
  default: 'bg-slate-100 text-slate-700',
  positive: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
  isLoading = false,
  className,
}) {
  return (
    <Card className={cn('shadow-sm', TONE_ACCENTS[tone] || TONE_ACCENTS.default, className)}>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {title}
            </p>
            {isLoading ? (
              <Skeleton className="h-7 w-28 mt-1" />
            ) : (
              <div className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                {value}
              </div>
            )}
            {subtitle && (
              <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
            )}
          </div>
          {Icon && (
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
                ICON_BG[tone] || ICON_BG.default
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
