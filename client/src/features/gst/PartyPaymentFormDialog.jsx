import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AmountDisplay, FormDialog } from '@/components/common';
import { formatINR, roundRupee, toISTDateInputValue } from '@/utils/format';

const partyPaymentFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .finite('Amount must be finite')
    .gt(0, 'Payment amount must be greater than 0'),
  remark: z
    .string()
    .trim()
    .max(250, 'Remark cannot exceed 250 characters')
    .optional()
    .default(''),
});

export function PartyPaymentFormDialog({
  open,
  onOpenChange,
  partyName = '',
  initialData = null,
  currentPendingAmount = 0,
  onSubmit,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData?._id);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(partyPaymentFormSchema),
    defaultValues: {
      date: toISTDateInputValue(),
      amount: '',
      remark: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        date: toISTDateInputValue(initialData.date),
        amount: initialData.amount ?? '',
        remark: initialData.remark || '',
      });
    } else {
      reset({
        date: toISTDateInputValue(),
        amount: '',
        remark: '',
      });
    }
  }, [open, initialData, reset]);

  const watchedAmount = watch('amount');

  const effectivePendingBefore = useMemo(() => {
    const base = Number(currentPendingAmount) || 0;
    if (!isEditing) return roundRupee(base);
    const prevAmt = Number(initialData?.amount) || 0;
    return roundRupee(base + prevAmt);
  }, [currentPendingAmount, isEditing, initialData]);

  const parsedAmount = useMemo(() => {
    const amt = Number(watchedAmount);
    return Number.isFinite(amt) && amt > 0 ? roundRupee(amt) : 0;
  }, [watchedAmount]);

  const remainingAfter = useMemo(() => {
    return roundRupee(effectivePendingBefore - parsedAmount);
  }, [effectivePendingBefore, parsedAmount]);

  return (
    <FormDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
      title={isEditing ? 'Edit Payment Entry' : 'Add Payment Received'}
      description={
        partyName
          ? `Record payment received from ${partyName}. Add multiple entries for partial payments.`
          : 'Record payment received from this party.'
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="party-payment-date">Date</Label>
            <Input
              id="party-payment-date"
              type="date"
              {...register('date')}
              disabled={isSubmitting}
            />
            {errors.date && (
              <p className="text-xs text-red-600">{errors.date.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="party-payment-amount">Amount Received (₹)</Label>
            <Input
              id="party-payment-amount"
              type="number"
              step="any"
              min="1"
              inputMode="decimal"
              {...register('amount')}
              disabled={isSubmitting}
            />
            {errors.amount && (
              <p className="text-xs text-red-600">{errors.amount.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="party-payment-remark">Note / Mode (Optional)</Label>
          <Input
            id="party-payment-remark"
            type="text"
            maxLength={250}
            placeholder="e.g. Cash, UPI, RTGS, Part 1..."
            {...register('remark')}
            disabled={isSubmitting}
          />
          {errors.remark && (
            <p className="text-xs text-red-600">{errors.remark.message}</p>
          )}
        </div>

        <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {isEditing
                ? 'Pending to Claim (Before Entry)'
                : 'Current Pending to Claim'}
            </span>
            <AmountDisplay
              value={effectivePendingBefore}
              tone={effectivePendingBefore > 0 ? 'warning' : 'neutral'}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Payment Received</span>
            <AmountDisplay value={parsedAmount} tone="positive" />
          </div>
          <div className="border-t border-slate-200 pt-2 flex items-center justify-between font-semibold">
            <span>Remaining to Claim</span>
            <span className="flex items-center gap-1.5">
              {remainingAfter < 0 ? (
                <span className="text-emerald-700 tabular-nums">
                  Advance {formatINR(Math.abs(remainingAfter))}
                </span>
              ) : (
                <AmountDisplay
                  value={remainingAfter}
                  tone={remainingAfter > 0 ? 'warning' : 'positive'}
                />
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isEditing ? 'Update Payment' : 'Save Payment'}</span>
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
