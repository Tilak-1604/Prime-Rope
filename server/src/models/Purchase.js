import mongoose from 'mongoose';
import Decimal from 'decimal.js';
import {
  multiplyMoney,
  roundMoney,
  toDecimal,
  toDecimal128,
} from '../utils/financial.js';
import { parseTransactionDate } from '../utils/date.js';
import { applyDecimalSerialization } from './schemaHelpers.js';

function validatePositiveDecimal(value) {
  try {
    return toDecimal(value).gt(0);
  } catch {
    return false;
  }
}

const purchaseItemSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [150, 'Item name cannot exceed 150 characters'],
    },
    weight: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Weight is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Weight must be greater than 0',
      },
    },
    rate: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Rate is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Rate must be greater than 0',
      },
    },
    total: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    remark: {
      type: String,
      trim: true,
      maxlength: [250, 'Remark cannot exceed 250 characters'],
      default: '',
    },
  },
  { _id: false }
);

const purchaseSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: () => parseTransactionDate(new Date()),
    },
    partyName: {
      type: String,
      required: [true, 'Party name is required'],
      trim: true,
      maxlength: [150, 'Party name cannot exceed 150 characters'],
    },
    items: {
      type: [purchaseItemSchema],
      default: undefined,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [500, 'Item summary cannot exceed 500 characters'],
    },
    weight: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Weight is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Weight must be greater than 0',
      },
    },
    rate: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Rate is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Rate must be greater than 0',
      },
    },
    total: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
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

purchaseSchema.index({ date: -1, createdAt: -1 });
purchaseSchema.index({ partyName: 1 });
purchaseSchema.index({ itemName: 1 });
purchaseSchema.index({ 'items.itemName': 1 });
purchaseSchema.index({ date: -1, partyName: 1 });

purchaseSchema.pre('validate', function computePurchaseTotal(next) {
  try {
    if (Array.isArray(this.items) && this.items.length > 0) {
      let sumWeight = new Decimal(0);
      let sumTotal = new Decimal(0);
      const names = [];

      for (const item of this.items) {
        if (item.weight !== undefined && item.rate !== undefined) {
          const itemTotal = multiplyMoney(item.weight, item.rate);
          item.total = toDecimal128(itemTotal, 0);
          sumWeight = sumWeight.plus(toDecimal(item.weight));
          sumTotal = sumTotal.plus(itemTotal);
        }
        if (item.itemName) names.push(item.itemName.trim());
      }

      const roundedTotal = roundMoney(sumTotal);
      this.weight = toDecimal128(sumWeight);
      this.total = toDecimal128(roundedTotal, 0);
      this.itemName = names.join(', ');
      if (this.items.length === 1) {
        this.rate = this.items[0].rate;
      } else if (sumWeight.gt(0)) {
        this.rate = toDecimal128(roundMoney(roundedTotal.div(sumWeight)), 0);
      }
    } else if (this.weight !== undefined && this.rate !== undefined) {
      const computedTotal = multiplyMoney(this.weight, this.rate);
      this.total = toDecimal128(computedTotal, 0);
      if (this.itemName) {
        this.items = [
          {
            itemName: this.itemName,
            weight: this.weight,
            rate: this.rate,
            total: this.total,
          },
        ];
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

purchaseSchema.pre('findOneAndUpdate', async function recomputeOnUpdate(next) {
  try {
    const update = this.getUpdate() || {};
    const target = update.$set || update;

    delete update.total;
    if (update.$set) delete update.$set.total;

    if (target.weight !== undefined || target.rate !== undefined) {
      const existing = await this.model.findOne(this.getQuery()).lean();
      if (existing) {
        const nextWeight = target.weight ?? existing.weight;
        const nextRate = target.rate ?? existing.rate;
        const computedTotal = toDecimal128(
          multiplyMoney(nextWeight, nextRate),
          0
        );
        if (update.$set) {
          update.$set.total = computedTotal;
        } else {
          update.total = computedTotal;
        }
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

applyDecimalSerialization(purchaseSchema, ['weight', 'rate', 'total']);

export const Purchase = mongoose.model('Purchase', purchaseSchema);
