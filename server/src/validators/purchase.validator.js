import { z } from 'zod';
import {
  baseListQuerySchema,
  positiveDecimalField,
  transactionDateField,
  trimmedNonEmptyString,
} from './common.js';

export const purchaseItemSchema = z.object({
  itemName: trimmedNonEmptyString('Item name'),
  weight: positiveDecimalField('Weight'),
  rate: positiveDecimalField('Rate'),
  remark: z
    .string()
    .trim()
    .max(250, 'Remark cannot exceed 250 characters')
    .optional()
    .default(''),
});

// Supports either `items: [...]` (multi-item) or legacy single-item fields (`itemName`, `weight`, `rate`).
// `total` is intentionally excluded so clients cannot override server-side calculations.
export const createPurchaseSchema = z
  .object({
    date: transactionDateField(true)
      .optional()
      .default(() => transactionDateField(true).parse(undefined)),
    partyName: trimmedNonEmptyString('Party name'),
    items: z.array(purchaseItemSchema).min(1, 'At least one item is required').optional(),
    itemName: trimmedNonEmptyString('Item name').optional(),
    weight: positiveDecimalField('Weight').optional(),
    rate: positiveDecimalField('Rate').optional(),
  })
  .superRefine((data, ctx) => {
    const hasItems = Array.isArray(data.items) && data.items.length > 0;
    const hasSingle =
      data.itemName !== undefined &&
      data.weight !== undefined &&
      data.rate !== undefined;
    if (!hasItems && !hasSingle) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide at least one item with itemName, weight, and rate',
        path: ['items'],
      });
    }
  });

export const updatePurchaseSchema = z
  .object({
    date: transactionDateField(false).optional(),
    partyName: trimmedNonEmptyString('Party name').optional(),
    items: z.array(purchaseItemSchema).min(1, 'At least one item is required').optional(),
    itemName: trimmedNonEmptyString('Item name').optional(),
    weight: positiveDecimalField('Weight').optional(),
    rate: positiveDecimalField('Rate').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required',
  });

export const listPurchaseQuerySchema = baseListQuerySchema.extend({
  partyName: z.string().trim().optional(),
  itemName: z.string().trim().optional(),
});
