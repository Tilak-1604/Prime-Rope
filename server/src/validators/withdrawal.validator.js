import { z } from 'zod';
import {
  baseListQuerySchema,
  positiveDecimalField,
  transactionDateField,
} from './common.js';

export const createWithdrawalSchema = z.object({
  date: transactionDateField(true).optional().default(() => transactionDateField(true).parse(undefined)),
  amount: positiveDecimalField('Amount'),
});

export const updateWithdrawalSchema = z
  .object({
    date: transactionDateField(false).optional(),
    amount: positiveDecimalField('Amount').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required',
  });

export const listWithdrawalQuerySchema = baseListQuerySchema;

export const karigarIncomeQuerySchema = baseListQuerySchema;

export const karigarLedgerQuerySchema = baseListQuerySchema.extend({
  transactionType: z.enum(['all', 'income', 'upad']).optional().default('all'),
  tab: z.enum(['income', 'upad', 'ledger']).optional(),
});
