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

const partyPaymentSchema = new mongoose.Schema(
  {
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GstParty',
      required: [true, 'Party ID is required'],
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: () => parseTransactionDate(new Date()),
    },
    amount: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Payment amount is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v, 0)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Payment amount must be greater than 0',
      },
    },
    remark: {
      type: String,
      trim: true,
      maxlength: [250, 'Remark cannot exceed 250 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

partyPaymentSchema.index({ partyId: 1, date: -1, createdAt: -1 });

applyDecimalSerialization(partyPaymentSchema, ['amount']);

export const PartyPayment = mongoose.model('PartyPayment', partyPaymentSchema);
