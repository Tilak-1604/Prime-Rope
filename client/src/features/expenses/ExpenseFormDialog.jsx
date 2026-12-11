import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AutocompleteInput, FormDialog } from '@/components/common';
import { formatINR, roundRupee, toISTDateInputValue } from '@/utils/format';

const expenseFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  expenseName: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, 'Expense name is required'),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .finite('Amount must be finite')
    .gt(0, 'Amount must be greater than 0'),
});

export function ExpenseFormDialog({
  open,
  onOpenChange,
  initialData = null,
  suggestions = { expenseNames: [] },
  existingRecords = [],
  onSubmit,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData?._id);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      date: toISTDateInputValue(),
      expenseName: '',
      amount: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        date: toISTDateInputValue(initialData.date),
        expenseName: initialData.expenseName || '',
        amount: initialData.amount ?? '',
      });
    } else {
      reset({
        date: toISTDateInputValue(),
        expenseName: '',
        amount: '',
      });
    }
  }, [open, initialData, reset]);

  const [watchedDate, watchedName, watchedAmount] = watch([
    'date',
    'expenseName',
    'amount',
  ]);

  const hasLocalDuplicate = useMemo(() => {
    const name = String(watchedName || '').trim().toLowerCase();
    const amt = Number(watchedAmount);
    if (!watchedDate || !name || !Number.isFinite(amt) || amt <= 0) {
      return false;
    }

    const roundedAmt = roundRupee(amt);
    return existingRecords.some((rec) => {
      if (initialData?._id && rec._id === initialData._id) return false;
      return (
        toISTDateInputValue(rec.date) === watchedDate &&
        rec.expenseName?.trim().toLowerCase() === name &&
        roundRupee(rec.amount) === roundedAmt
      );
    });
  }, [watchedDate, watchedName, watchedAmount, existingRecords, initialData]);

  return (
    <FormDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
      title={isEditing ? 'Edit Expense' : 'Add Expense'}
      description="Record a business expense entry. Supports English and Gujarati text."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {hasLocalDuplicate && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Possible duplicate expense</p>
              <p className="mt-0.5 text-amber-800">
                An expense with the same date, name, and amount already exists. You can still save if this is intentional.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="expense-date">Date</Label>
          <Input
            id="expense-date"
            type="date"
            {...register('date')}
            disabled={isSubmitting}
          />
          {errors.date && (
            <p className="text-xs text-red-600">{errors.date.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expense-name">Expense Name</Label>
          <Controller
            name="expenseName"
            control={control}
            render={({ field }) => (
              <AutocompleteInput
                id="expense-name"
                value={field.value}
                onChange={field.onChange}
                suggestions={suggestions.expenseNames}
                disabled={isSubmitting}
              />
            )}
          />
          {errors.expenseName && (
            <p className="text-xs text-red-600">{errors.expenseName.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expense-amount">Amount (₹)</Label>
          <Input
            id="expense-amount"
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
          {Number.isFinite(Number(watchedAmount)) &&
            Number(watchedAmount) > 0 &&
            !Number.isInteger(Number(watchedAmount)) && (
              <p className="text-xs text-slate-600 tabular-nums">
                Saved rounded amount: {formatINR(watchedAmount)}
              </p>
            )}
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
            <span>{isEditing ? 'Update Expense' : 'Save Expense'}</span>
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
