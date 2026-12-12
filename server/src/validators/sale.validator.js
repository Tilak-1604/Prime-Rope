import { z } from 'zod';
import {
  baseListQuerySchema,
  nonNegativeDecimalField,
  positiveDecimalField,
  transactionDateField,
  trimmedNonEmptyString,
} from './common.js';

export const saleItemSchema = z.object({
  itemName: trimmedNonEmptyString('Item name'),
  weight: positiveDecimalField('Weight'),
  rate: positiveDecimalField('Selling rate'),
  labourRate: nonNegativeDecimalField('Labour rate'),
  remark: z
    .string()
    .trim()
    .max(250, 'Remark cannot exceed 250 characters')
    .optional()
    .default(''),
});

// Supports either `items: [...]` (multi-item) or legacy single-item fields.
// `total` and `labourAmount` are intentionally excluded so clients cannot override server-side calculations.
export const createSaleSchema = z
  .object({
    date: transactionDateField(true)
      .optional()
      .default(() => transactionDateField(true).parse(undefined)),
    billNo: z
      .string()
      .trim()
      .max(50, 'Bill number cannot exceed 50 characters')
      .optional()
      .default(''),
    partyName: trimmedNonEmptyString('Party name'),
    items: z.array(saleItemSchema).min(1, 'At least one item is required').optional(),
    itemName: trimmedNonEmptyString('Item name').optional(),
    weight: positiveDecimalField('Weight').optional(),
    rate: positiveDecimalField('Selling rate').optional(),
    labourRate: nonNegativeDecimalField('Labour rate').optional(),
  })
  .superRefine((data, ctx) => {
    const hasItems = Array.isArray(data.items) && data.items.length > 0;
    const hasSingle =
      data.itemName !== undefined &&
      data.weight !== undefined &&
      data.rate !== undefined &&
      data.labourRate !== undefined;
    if (!hasItems && !hasSingle) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Provide at least one item with itemName, weight, selling rate, and labour rate',
        path: ['items'],
      });
    }
  });

export const updateSaleSchema = z
  .object({
    date: transactionDateField(false).optional(),
    partyName: trimmedNonEmptyString('Party name').optional(),
    items: z.array(saleItemSchema).min(1, 'At least one item is required').optional(),
    itemName: trimmedNonEmptyString('Item name').optional(),
    weight: positiveDecimalField('Weight').optional(),
    rate: positiveDecimalField('Selling rate').optional(),
    labourRate: nonNegativeDecimalField('Labour rate').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required',
  });

export const listSaleQuerySchema = baseListQuerySchema.extend({
  partyName: z.string().trim().optional(),
  itemName: z.string().trim().optional(),
});
