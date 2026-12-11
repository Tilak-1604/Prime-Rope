import { useEffect, useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AutocompleteInput, FormDialog } from '@/components/common';
import { formatINR, formatWeight, roundRupee, toISTDateInputValue } from '@/utils/format';

const purchaseItemFormSchema = z.object({
  itemName: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, 'Item name is required'),
  weight: z.coerce
    .number({ invalid_type_error: 'Enter valid weight' })
    .finite('Weight must be finite')
    .gt(0, 'Weight > 0'),
  rate: z.coerce
    .number({ invalid_type_error: 'Enter valid rate' })
    .finite('Rate must be finite')
    .gt(0, 'Rate > 0'),
  remark: z
    .string()
    .trim()
    .max(250, 'Remark cannot exceed 250 characters')
    .optional()
    .default(''),
});

const purchaseFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  partyName: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, 'Party name is required'),
  items: z.array(purchaseItemFormSchema).min(1, 'Add at least one item'),
});

export function PurchaseFormDialog({
  open,
  onOpenChange,
  initialData = null,
  suggestions = { partyNames: [], itemNames: [] },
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
    formState: { errors },
  } = useForm({
    resolver: zodResolver(purchaseFormSchema),
    defaultValues: {
      date: toISTDateInputValue(),
      partyName: '',
      items: [{ itemName: '', weight: '', rate: '', remark: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      const initialItems =
        Array.isArray(initialData.items) && initialData.items.length > 0
          ? initialData.items.map((it) => ({
            itemName: it.itemName || '',
            weight: it.weight ?? '',
            rate: it.rate ?? '',
            remark: it.remark || '',
          }))
          : [
            {
              itemName: initialData.itemName || '',
              weight: initialData.weight ?? '',
              rate: initialData.rate ?? '',
              remark: initialData.remark || '',
            },
          ];

      reset({
        date: toISTDateInputValue(initialData.date),
        partyName: initialData.partyName || '',
        items: initialItems,
      });
    } else {
      reset({
        date: toISTDateInputValue(),
        partyName: '',
        items: [{ itemName: '', weight: '', rate: '', remark: '' }],
      });
    }
  }, [open, initialData, reset]);

  const watchedDate = useWatch({ control, name: 'date' });
  const watchedParty = useWatch({ control, name: 'partyName' });
  const watchedItems = useWatch({ control, name: 'items' });

  let rawTotalWeight = 0;
  let rawTotalAmount = 0;
  for (const item of watchedItems || []) {
    const w = Number(item?.weight);
    const r = Number(item?.rate);
    if (Number.isFinite(w) && w > 0) rawTotalWeight += w;
    if (Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0) {
      rawTotalAmount += roundRupee(w * r);
    }
  }
  const previewTotalWeight =
    Math.round((rawTotalWeight + Number.EPSILON) * 1000) / 1000;
  const previewTotalAmount = roundRupee(rawTotalAmount);

  const hasLocalDuplicate = useMemo(() => {
    const party = String(watchedParty || '').trim().toLowerCase();
    const itemSummary = (watchedItems || [])
      .map((i) => String(i?.itemName || '').trim().toLowerCase())
      .filter(Boolean)
      .join(', ');
    if (!watchedDate || !party || !itemSummary || previewTotalWeight <= 0) {
      return false;
    }

    return existingRecords.some((rec) => {
      if (initialData?._id && rec._id === initialData._id) return false;
      return (
        toISTDateInputValue(rec.date) === watchedDate &&
        rec.partyName?.trim().toLowerCase() === party &&
        rec.itemName?.trim().toLowerCase() === itemSummary &&
        Number(rec.weight) === previewTotalWeight
      );
    });
  }, [
    watchedDate,
    watchedParty,
    watchedItems,
    previewTotalWeight,
    existingRecords,
    initialData,
  ]);

  return (
    <FormDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
      title={isEditing ? 'Edit Purchase' : 'Add Purchase'}
      description="Enter supplier details and one or more items. Totals are calculated on save."
      className="max-w-3xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {hasLocalDuplicate && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Possible duplicate purchase</p>
              <p className="mt-0.5 text-amber-800">
                A record with the same date, party, items, and weight already exists. You can still save if intentional.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="purchase-date">Date</Label>
            <Input
              id="purchase-date"
              type="date"
              {...register('date')}
              disabled={isSubmitting}
            />
            {errors.date && (
              <p className="text-xs text-red-600">{errors.date.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="purchase-party">Party Name (Supplier)</Label>
            <Controller
              name="partyName"
              control={control}
              render={({ field }) => (
                <AutocompleteInput
                  id="purchase-party"
                  value={field.value}
                  onChange={field.onChange}
                  suggestions={suggestions.partyNames}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.partyName && (
              <p className="text-xs text-red-600">{errors.partyName.message}</p>
            )}
          </div>
        </div>

        {/* Multi-Item Rows */}
        <div className="space-y-3">
          <Label>Items</Label>

          <div className="space-y-2.5">
            {fields.map((fieldItem, index) => {
              const rowWeight = Number(watchedItems?.[index]?.weight);
              const rowRate = Number(watchedItems?.[index]?.rate);
              const rowTotal =
                Number.isFinite(rowWeight) &&
                  Number.isFinite(rowRate) &&
                  rowWeight > 0 &&
                  rowRate > 0
                  ? roundRupee(rowWeight * rowRate)
                  : 0;

              const itemErr = errors.items?.[index];

              return (
                <div
                  key={fieldItem.id}
                  className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                    <div className="sm:col-span-5 space-y-1">
                      <Label
                        htmlFor={`purchase-item-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Item Name
                      </Label>
                      <Controller
                        name={`items.${index}.itemName`}
                        control={control}
                        render={({ field }) => (
                          <AutocompleteInput
                            id={`purchase-item-${index}`}
                            value={field.value}
                            onChange={field.onChange}
                            suggestions={suggestions.itemNames}
                            disabled={isSubmitting}
                          />
                        )}
                      />
                      {itemErr?.itemName && (
                        <p className="text-xs text-red-600">
                          {itemErr.itemName.message}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <Label
                        htmlFor={`purchase-weight-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Weight (kg)
                      </Label>
                      <Input
                        id={`purchase-weight-${index}`}
                        type="number"
                        step="any"
                        min="0.001"
                        inputMode="decimal"
                        {...register(`items.${index}.weight`)}
                        disabled={isSubmitting}
                      />
                      {itemErr?.weight && (
                        <p className="text-xs text-red-600">
                          {itemErr.weight.message}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <Label
                        htmlFor={`purchase-rate-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Rate (₹)
                      </Label>
                      <Input
                        id={`purchase-rate-${index}`}
                        type="number"
                        step="any"
                        min="0.01"
                        inputMode="decimal"
                        {...register(`items.${index}.rate`)}
                        disabled={isSubmitting}
                      />
                      {itemErr?.rate && (
                        <p className="text-xs text-red-600">
                          {itemErr.rate.message}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <span className="block text-xs font-medium text-slate-600">
                        Total
                      </span>
                      <div className="flex h-9 items-center rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 tabular-nums">
                        {formatINR(rowTotal)}
                      </div>
                    </div>

                    <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={fields.length <= 1 || isSubmitting}
                        onClick={() => remove(index)}
                        aria-label={`Remove item ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-2 space-y-1">
                    <Label
                      htmlFor={`purchase-remark-${index}`}
                      className="text-xs text-slate-600"
                    >
                      Remark
                    </Label>
                    <Input
                      id={`purchase-remark-${index}`}
                      type="text"
                      maxLength={250}
                      {...register(`items.${index}.remark`)}
                      disabled={isSubmitting}
                    />
                    {itemErr?.remark && (
                      <p className="text-xs text-red-600">
                        {itemErr.remark.message}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              append({ itemName: '', weight: '', rate: '', remark: '' })
            }
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Item</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div>
            <p className="text-xs font-medium text-slate-600">
              Purchase Summary ({fields.length}{' '}
              {fields.length === 1 ? 'item' : 'items'})
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              Total Weight: {formatWeight(previewTotalWeight)}
            </p>
          </div>
          <p className="text-lg font-semibold text-slate-900 tabular-nums">
            {formatINR(previewTotalAmount)}
          </p>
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
            <span>{isEditing ? 'Update Purchase' : 'Save Purchase'}</span>
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
