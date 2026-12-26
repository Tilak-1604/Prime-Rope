import { z } from 'zod';
import {
  positiveDecimalField,
  transactionDateField,
  trimmedNonEmptyString,
} from './common.js';

export const createGstPartySchema = z.object({
  partyName: trimmedNonEmptyString('Party name', 150),
  gstNumber: trimmedNonEmptyString('GST number', 20).transform((v) =>
    v.toUpperCase()
  ),
  address: trimmedNonEmptyString('Address', 500),
});

export const updateGstPartySchema = createGstPartySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const createPartyPaymentSchema = z.object({
  date: transactionDateField(true)
    .optional()
    .default(() => transactionDateField(true).parse(undefined)),
  amount: positiveDecimalField('Amount'),
  remark: z
    .string()
    .trim()
    .max(250, 'Remark cannot exceed 250 characters')
    .optional()
    .default(''),
});

export const updatePartyPaymentSchema = z
  .object({
    date: transactionDateField(false).optional(),
    amount: positiveDecimalField('Amount').optional(),
    remark: z
      .string()
      .trim()
      .max(250, 'Remark cannot exceed 250 characters')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required',
  });
