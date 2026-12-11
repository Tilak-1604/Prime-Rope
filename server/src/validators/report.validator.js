import { z } from 'zod';
import { DATE_PRESETS } from '../utils/date.js';

export const REPORT_TYPES = [
  'purchase',
  'expense',
  'sales',
  'karigar_income',
  'karigar_upad',
  'karigar_ledger',
  'monthly_business',
  'yearly_business',
  'custom_range',
  'overall_business',
];

export const reportQuerySchema = z.object({
  reportType: z.enum(REPORT_TYPES).default('overall_business'),
  datePreset: z.enum(DATE_PRESETS).optional().default('this_month'),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  search: z.string().trim().optional(),
  partyName: z.string().trim().optional(),
  itemName: z.string().trim().optional(),
  expenseName: z.string().trim().optional(),
  transactionType: z.enum(['all', 'income', 'upad']).optional().default('all'),
});
