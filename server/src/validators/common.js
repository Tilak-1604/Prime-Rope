import mongoose from 'mongoose';
import { z } from 'zod';
import { DATE_PRESETS, parseTransactionDate } from '../utils/date.js';
import { toDecimal } from '../utils/financial.js';

export function trimmedNonEmptyString(label, maxLength = 150) {
  return z
    .string({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a string`,
    })
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: `${label} cannot be empty`,
    })
    .refine((val) => val.length <= maxLength, {
      message: `${label} cannot exceed ${maxLength} characters`,
    });
}

function parseDecimalInput(label, val, ctx) {
  if (typeof val === 'boolean' || val === null || val === undefined || val === '') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${label} must be a valid number`,
    });
    return z.NEVER;
  }

  try {
    const dec = toDecimal(val);
    return dec.toString();
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${label} must be a valid finite number`,
    });
    return z.NEVER;
  }
}

export function positiveDecimalField(label) {
  return z
    .any()
    .transform((val, ctx) => parseDecimalInput(label, val, ctx))
    .refine((val) => toDecimal(val).gt(0), {
      message: `${label} must be greater than 0`,
    });
}

export function nonNegativeDecimalField(label) {
  return z
    .any()
    .transform((val, ctx) => parseDecimalInput(label, val, ctx))
    .refine((val) => toDecimal(val).gte(0), {
      message: `${label} must be 0 or greater`,
    });
}

export function transactionDateField(defaultToToday = true) {
  const base = z.any().transform((val, ctx) => {
    if (val === undefined || val === null || val === '') {
      if (defaultToToday) {
        return parseTransactionDate(new Date());
      }
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Date is required',
      });
      return z.NEVER;
    }

    try {
      return parseTransactionDate(val);
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: error.message || 'Invalid date',
      });
      return z.NEVER;
    }
  });

  return base;
}

export const objectIdSchema = z
  .string({ required_error: 'ID is required' })
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid MongoDB ObjectId',
  });

export const baseListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().optional(),
  datePreset: z.enum(DATE_PRESETS).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});
