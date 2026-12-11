import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AmountDisplay, FormDialog } from '@/components/common';
import { formatINR, toISTDateInputValue } from '@/utils/format';

const withdrawalFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .finite('Amount must be finite')
    .gt(0, 'Withdrawal amount must be greater than 0'),
});

export function WithdrawalFormDialog({
  open,
  onOpenChange,
  initialData = null,
  currentPendingBalance = 0,
  onSubmit,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData?._id);
  const [confirmAdvance, setConfirmAdvance] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(withdrawalFormSchema),
    defaultValues: {
      date: toISTDateInputValue(),
      amount: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setConfirmAdvance(false);
    if (initialData) {
      reset({
        date: toISTDateInputValue(initialData.date),
        amount: initialData.amount ?? '',
      });
    } else {
      reset({
        date: toISTDateInputValue(),
        amount: '',
      });
    }
  }, [open, initialData, reset]);

  const watchedAmount = watch('amount');

  // When editing an existing withdrawal, add back its old amount to compute the balance before this entry.
  const effectivePendingBefore = useMemo(() => {
    const base = Number(currentPendingBalance) || 0;
    if (!isEditing) return base;
    const prevAmt = Number(initialData?.amount) || 0;
    return Math.round((base + prevAmt + Number.EPSILON) * 100) / 100;
  }, [currentPendingBalance, isEditing, initialData]);

  const parsedNewAmount = useMemo(() => {
    const amt = Number(watchedAmount);
    return Number.isFinite(amt) && amt > 0 ? amt : 0;
  }, [watchedAmount]);

  const remainingBalance = useMemo(() => {
    return (
      Math.round(
        (effectivePendingBefore - parsedNewAmount + Number.EPSILON) * 100
      ) / 100
    );
  }, [effectivePendingBefore, parsedNewAmount]);

  const exceedsBalance = parsedNewAmount > 0 && remainingBalance < 0;

  useEffect(() => {
    if (!exceedsBalance) {
      setConfirmAdvance(false);
    }
  }, [exceedsBalance]);

  const handleFormSubmit = (values) => {
    if (exceedsBalance && !confirmAdvance) return;
    onSubmit(values);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
      title={isEditing ? 'Edit Upad Withdrawal' : 'Record Upad Withdrawal'}
      description="Record a labour withdrawal (Upad). Withdrawals are not counted as separate business expenses."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="upad-date">Date</Label>
            <Input
              id="upad-date"
              type="date"
              {...register('date')}
              disabled={isSubmitting}
            />
            {errors.date && (
              <p className="text-xs text-red-600">{errors.date.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="upad-amount">Withdrawal Amount (₹)</Label>
            <Input
              id="upad-amount"
              type="number"
              step="any"
              min="0.01"
              inputMode="decimal"
              {...register('amount')}
              disabled={isSubmitting}
            />
            {errors.amount && (
              <p className="text-xs text-red-600">{errors.amount.message}</p>
            )}
          </div>
        </div>

        {/* Balance Impact Preview */}
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {isEditing
                ? 'Pending Balance (Before Entry)'
                : 'Current Total Pending Balance'}
            </span>
            <AmountDisplay value={effectivePendingBefore} tone="auto" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">New Withdrawal Amount</span>
            <AmountDisplay value={parsedNewAmount} tone="neutral" />
          </div>
          <div className="border-t border-slate-200 pt-2 flex items-center justify-between font-semibold">
            <span>Remaining Balance After Withdrawal</span>
            <span className="flex items-center gap-1.5">
              <AmountDisplay value={remainingBalance} tone="auto" />
              {remainingBalance < 0 && (
                <span className="text-xs font-medium text-red-700">
                  (Advance Paid)
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Over-balance warning + explicit confirmation */}
        {exceedsBalance && (
          <div
            role="alert"
            className="rounded-md border border-amber-300 bg-amber-50 p-3.5 space-y-2.5 text-xs text-amber-950"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">
                  Withdrawal exceeds available pending balance
                </p>
                <p className="mt-0.5 text-amber-900">
                  This withdrawal will result in an advance paid of{' '}
                  <span className="font-semibold">
                    {formatINR(Math.abs(remainingBalance))}
                  </span>
                  . Please confirm before saving.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none pt-1 font-medium text-amber-950">
              <input
                type="checkbox"
                checked={confirmAdvance}
                onChange={(e) => setConfirmAdvance(e.target.checked)}
                className="h-4 w-4 rounded border-amber-400 text-primary focus:ring-2 focus:ring-ring"
              />
              <span>
                I confirm recording this withdrawal as an advance payment.
              </span>
            </label>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || (exceedsBalance && !confirmAdvance)}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isEditing ? 'Update Upad' : 'Save Upad'}</span>
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
