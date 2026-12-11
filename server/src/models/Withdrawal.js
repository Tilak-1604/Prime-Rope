import mongoose from 'mongoose';
import { toDecimal, toDecimal128 } from '../utils/financial.js';
import { parseTransactionDate } from '../utils/date.js';
import { applyDecimalSerialization } from './schemaHelpers.js';

function validatePositiveDecimal(value) {
  try {
    return toDecimal(value).gt(0);
  } catch {
    return false;
  }
}

const withdrawalSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: () => parseTransactionDate(new Date()),
    },
    amount: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Withdrawal amount is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v, 2)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Withdrawal amount must be greater than 0',
      },
    },
  },
  {
    timestamps: true,
  }
);

withdrawalSchema.index({ date: -1, createdAt: -1 });

applyDecimalSerialization(withdrawalSchema, ['amount']);

export const Withdrawal = mongoose.model('Withdrawal', withdrawalSchema);
