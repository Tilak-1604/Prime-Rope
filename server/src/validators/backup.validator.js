import { z } from 'zod';
import {
  nonNegativeDecimalField,
  objectIdSchema,
  positiveDecimalField,
  transactionDateField,
  trimmedNonEmptyString,
} from './common.js';

export const BACKUP_SCHEMA_VERSION = '1.0.0';

export const updatePreferenceSchema = z.object({
  businessName: trimmedNonEmptyString('Business name', 150),
});

const isoTimestampSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Invalid timestamp',
  });

const backupPurchaseRecordSchema = z.object({
  _id: objectIdSchema,
  date: transactionDateField(false),
  partyName: trimmedNonEmptyString('Party name'),
  items: z
    .array(
      z.object({
        itemName: trimmedNonEmptyString('Item name'),
        weight: positiveDecimalField('Weight'),
        rate: positiveDecimalField('Rate'),
        remark: z.string().trim().max(250).optional().default(''),
      })
    )
    .optional(),
  itemName: trimmedNonEmptyString('Item name'),
  weight: positiveDecimalField('Weight'),
  rate: positiveDecimalField('Rate'),
  createdAt: isoTimestampSchema.optional(),
  updatedAt: isoTimestampSchema.optional(),
});

const backupExpenseRecordSchema = z.object({
  _id: objectIdSchema,
  date: transactionDateField(false),
  expenseName: trimmedNonEmptyString('Expense name'),
  amount: positiveDecimalField('Amount'),
  createdAt: isoTimestampSchema.optional(),
  updatedAt: isoTimestampSchema.optional(),
});

const backupSaleRecordSchema = z.object({
  _id: objectIdSchema,
  date: transactionDateField(false),
  partyName: trimmedNonEmptyString('Party name'),
  items: z
    .array(
      z.object({
        itemName: trimmedNonEmptyString('Item name'),
        weight: positiveDecimalField('Weight'),
        rate: positiveDecimalField('Selling rate'),
        labourRate: nonNegativeDecimalField('Labour rate'),
        remark: z.string().trim().max(250).optional().default(''),
      })
    )
    .optional(),
  itemName: trimmedNonEmptyString('Item name'),
  weight: positiveDecimalField('Weight'),
  rate: positiveDecimalField('Selling rate'),
  labourRate: nonNegativeDecimalField('Labour rate'),
  createdAt: isoTimestampSchema.optional(),
  updatedAt: isoTimestampSchema.optional(),
});

const backupWithdrawalRecordSchema = z.object({
  _id: objectIdSchema,
  date: transactionDateField(false),
  amount: positiveDecimalField('Amount'),
  createdAt: isoTimestampSchema.optional(),
  updatedAt: isoTimestampSchema.optional(),
});

export const backupPayloadSchema = z.object({
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION, {
    errorMap: () => ({
      message: `Unsupported backup schemaVersion. Expected "${BACKUP_SCHEMA_VERSION}".`,
    }),
  }),
  createdAt: isoTimestampSchema,
  preferences: z
    .object({
      businessName: trimmedNonEmptyString('Business name', 150).optional(),
    })
    .optional(),
  data: z.object({
    purchases: z.array(backupPurchaseRecordSchema),
    expenses: z.array(backupExpenseRecordSchema),
    sales: z.array(backupSaleRecordSchema),
    withdrawals: z.array(backupWithdrawalRecordSchema),
  }),
});

export const restoreRequestSchema = z.object({
  confirmRestore: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit confirmation (confirmRestore: true) is required',
    }),
  }),
  backup: backupPayloadSchema,
});
