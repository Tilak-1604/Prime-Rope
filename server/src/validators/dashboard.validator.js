import { z } from 'zod';
import { DATE_PRESETS } from '../utils/date.js';

export const dashboardQuerySchema = z.object({
  datePreset: z.enum(DATE_PRESETS).optional().default('this_month'),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});
