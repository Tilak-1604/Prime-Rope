import { z } from 'zod';
import {
  baseListQuerySchema,
  positiveDecimalField,
  transactionDateField,
  trimmedNonEmptyString,
} from './common.js';

export const createExpenseSchema = z.object({
  date: transactionDateField(true).optional().default(() => transactionDateField(true).parse(undefined)),
  expenseName: trimmedNonEmptyString('Expense name'),
  amount: positiveDecimalField('Amount'),
});

export const updateExpenseSchema = z
  .object({
    date: transactionDateField(false).optional(),
    expenseName: trimmedNonEmptyString('Expense name').optional(),
    amount: positiveDecimalField('Amount').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required',
  });

export const listExpenseQuerySchema = baseListQuerySchema.extend({
  expenseName: z.string().trim().optional(),
});
