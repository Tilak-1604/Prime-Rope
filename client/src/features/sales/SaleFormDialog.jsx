import { useEffect, useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Info, Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { AutocompleteInput, FormDialog } from '@/components/common';
import { useGstPartiesQuery } from '@/features/gst/useGstParties';
import { formatINR, formatWeight, roundRupee, toISTDateInputValue } from '@/utils/format';

const saleItemFormSchema = z.object({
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
    .finite('Selling rate must be finite')
    .gt(0, 'Rate > 0'),
  labourRate: z.coerce
    .number({ invalid_type_error: 'Enter valid labour rate' })
    .finite('Labour rate must be finite')
    .min(0, 'Labour >= 0'),
  remark: z
    .string()
    .trim()
    .max(250, 'Remark cannot exceed 250 characters')
    .optional()
    .default(''),
});

const saleFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  billNo: z
    .string()
    .trim()
    .max(50, 'Bill number cannot exceed 50 characters')
    .optional()
    .default(''),
  partyName: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, 'Party name is required'),
  items: z.array(saleItemFormSchema).min(1, 'Add at least one item'),
});

export function SaleFormDialog({
  open,
  onOpenChange,
  initialData = null,
  suggestions = { partyNames: [], itemNames: [] },
  existingRecords = [],
  onSubmit,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData?._id);
  const gstPartiesQuery = useGstPartiesQuery({}, open);

  const partyOptions = useMemo(() => {
    const gstRecords = gstPartiesQuery.data?.data?.records || [];
    const seen = new Map();

    for (const p of gstRecords) {
      const normalized =
        typeof p?.partyName === 'string'
          ? p.partyName.trim().replace(/\s+/g, ' ')
          : '';
      if (!normalized) continue;
      const key = normalized.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, normalized);
      }
    }

    for (const name of suggestions.partyNames || []) {
      const normalized =
        typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
      if (!normalized) continue;
      const key = normalized.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, normalized);
      }
    }

    const list = Array.from(seen.values());
    const editingParty =
      typeof initialData?.partyName === 'string'
        ? initialData.partyName.trim()
        : '';
    if (editingParty && !list.includes(editingParty)) {
      list.push(editingParty);
    }

    return list.sort((a, b) => a.localeCompare(b));
  }, [gstPartiesQuery.data, suggestions.partyNames, initialData]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(saleFormSchema),
    defaultValues: {
      date: toISTDateInputValue(),
      billNo: '',
      partyName: '',
      items: [{ itemName: '', weight: '', rate: '', labourRate: '', remark: '' }],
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
              labourRate: it.labourRate ?? '',
              remark: it.remark || '',
            }))
          : [
              {
                itemName: initialData.itemName || '',
                weight: initialData.weight ?? '',
                rate: initialData.rate ?? '',
                labourRate: initialData.labourRate ?? '',
                remark: initialData.remark || '',
              },
            ];

      reset({
        date: toISTDateInputValue(initialData.date),
        billNo: initialData.billNo || '',
        partyName: initialData.partyName || '',
        items: initialItems,
      });
    } else {
      reset({
        date: toISTDateInputValue(),
        billNo: '',
        partyName: '',
        items: [{ itemName: '', weight: '', rate: '', labourRate: '', remark: '' }],
      });
    }
  }, [open, initialData, reset]);

  const watchedDate = useWatch({ control, name: 'date' });
  const watchedParty = useWatch({ control, name: 'partyName' });
  const watchedItems = useWatch({ control, name: 'items' });

  let rawTotalWeight = 0;
  let rawSalesTotal = 0;
  let rawLabourAmount = 0;
  for (const item of watchedItems || []) {
    const w = Number(item?.weight);
    const r = Number(item?.rate);
    const lr = Number(item?.labourRate);
    if (Number.isFinite(w) && w > 0) rawTotalWeight += w;
    if (Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0) {
      rawSalesTotal += roundRupee(w * r);
    }
    if (Number.isFinite(w) && Number.isFinite(lr) && w > 0 && lr >= 0) {
      rawLabourAmount += roundRupee(w * lr);
    }
  }
  const previewTotalWeight =
    Math.round((rawTotalWeight + Number.EPSILON) * 1000) / 1000;
  const previewSalesTotal = roundRupee(rawSalesTotal);
  const previewLabourAmount = roundRupee(rawLabourAmount);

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
      title={isEditing ? 'Edit Sale' : 'Add Sale'}
      description="Enter customer details and one or more items with selling and labour rates."
      className="max-w-4xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {isEditing && (
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700"
          >
            <Info className="h-4 w-4 mt-0.5 shrink-0 text-slate-500" />
            <p>
              Changing weight or labour rate on this sale will automatically update total labour income and pending balance.
            </p>
          </div>
        )}

        {hasLocalDuplicate && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Possible duplicate sale</p>
              <p className="mt-0.5 text-amber-800">
                A sale with the same date, party, items, and weight already exists. You can still save if intentional.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="sale-date">Date</Label>
            <Input
              id="sale-date"
              type="date"
              {...register('date')}
              disabled={isSubmitting}
            />
            {errors.date && (
              <p className="text-xs text-red-600">{errors.date.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sale-bill-no">Bill No.</Label>
            <Input
              id="sale-bill-no"
              type="text"
              maxLength={50}
              {...register('billNo')}
              disabled={isSubmitting}
            />
            {errors.billNo && (
              <p className="text-xs text-red-600">{errors.billNo.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sale-party">Party Name (Customer)</Label>
            <Controller
              name="partyName"
              control={control}
              render={({ field }) => (
                <Select
                  id="sale-party"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <option value="">Select party</option>
                  {partyOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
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
              const rowW = Number(watchedItems?.[index]?.weight);
              const rowR = Number(watchedItems?.[index]?.rate);
              const rowTotal =
                Number.isFinite(rowW) &&
                Number.isFinite(rowR) &&
                rowW > 0 &&
                rowR > 0
                  ? roundRupee(rowW * rowR)
                  : 0;
              const itemErr = errors.items?.[index];

              return (
                <div
                  key={fieldItem.id}
                  className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                    <div className="sm:col-span-4 space-y-1">
                      <Label
                        htmlFor={`sale-item-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Item Name
                      </Label>
                      <Controller
                        name={`items.${index}.itemName`}
                        control={control}
                        render={({ field }) => (
                          <AutocompleteInput
                            id={`sale-item-${index}`}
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
                        htmlFor={`sale-weight-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Weight (kg)
                      </Label>
                      <Input
                        id={`sale-weight-${index}`}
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
                        htmlFor={`sale-rate-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Selling Rate (₹)
                      </Label>
                      <Input
                        id={`sale-rate-${index}`}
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
                      <Label
                        htmlFor={`sale-labour-${index}`}
                        className="text-xs text-slate-600"
                      >
                        Labour Rate (₹)
                      </Label>
                      <Input
                        id={`sale-labour-${index}`}
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        {...register(`items.${index}.labourRate`)}
                        disabled={isSubmitting}
                      />
                      {itemErr?.labourRate && (
                        <p className="text-xs text-red-600">
                          {itemErr.labourRate.message}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 flex items-end gap-1.5">
                      <div className="flex-1 space-y-1">
                        <span className="block text-xs font-medium text-slate-600">
                          Total
                        </span>
                        <div className="flex h-9 items-center rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-900 tabular-nums">
                          {formatINR(rowTotal)}
                        </div>
                      </div>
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
                      htmlFor={`sale-remark-${index}`}
                      className="text-xs text-slate-600"
                    >
                      Remark
                    </Label>
                    <Input
                      id={`sale-remark-${index}`}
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
              append({
                itemName: '',
                weight: '',
                rate: '',
                labourRate: '',
                remark: '',
              })
            }
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Item</span>
          </Button>
        </div>

        {/* Clearly separated Sales Revenue vs Labour Cost previews */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
            <p className="text-xs font-medium text-emerald-900">
              Sales Revenue ({fields.length}{' '}
              {fields.length === 1 ? 'item' : 'items'} ·{' '}
              {formatWeight(previewTotalWeight)})
            </p>
            <p className="text-[11px] text-emerald-700">Weight × Selling Rate</p>
            <p className="mt-1 text-lg font-semibold text-emerald-900 tabular-nums">
              {formatINR(previewSalesTotal)}
            </p>
          </div>

          <div className="rounded-md border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
            <p className="text-xs font-medium text-amber-900">
              Labour Cost (Preview)
            </p>
            <p className="text-[11px] text-amber-700">Weight × Labour Rate</p>
            <p className="mt-1 text-lg font-semibold text-amber-900 tabular-nums">
              {formatINR(previewLabourAmount)}
            </p>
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
            <span>{isEditing ? 'Update Sale' : 'Save Sale'}</span>
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
