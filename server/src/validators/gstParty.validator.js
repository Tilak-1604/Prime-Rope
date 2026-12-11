import { z } from 'zod';
import { trimmedNonEmptyString } from './common.js';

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
