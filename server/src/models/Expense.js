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

const expenseSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: () => parseTransactionDate(new Date()),
    },
    expenseName: {
      type: String,
      required: [true, 'Expense name is required'],
      trim: true,
      maxlength: [150, 'Expense name cannot exceed 150 characters'],
    },
    amount: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Amount is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v, 2)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Expense amount must be greater than 0',
      },
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ date: -1, createdAt: -1 });
expenseSchema.index({ expenseName: 1 });

applyDecimalSerialization(expenseSchema, ['amount']);

export const Expense = mongoose.model('Expense', expenseSchema);
