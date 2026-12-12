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

function validateNonNegativeDecimal(value) {
  try {
    return toDecimal(value).gte(0);
  } catch {
    return false;
  }
}

const saleItemSchema = new mongoose.Schema(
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
      required: [true, 'Selling rate is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Selling rate must be greater than 0',
      },
    },
    total: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    labourRate: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Labour rate is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validateNonNegativeDecimal,
        message: 'Labour rate must be 0 or greater',
      },
    },
    labourAmount: {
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

const saleSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: () => parseTransactionDate(new Date()),
    },
    billNo: {
      type: String,
      trim: true,
      maxlength: [50, 'Bill number cannot exceed 50 characters'],
      default: '',
    },
    partyName: {
      type: String,
      required: [true, 'Party name is required'],
      trim: true,
      maxlength: [150, 'Party name cannot exceed 150 characters'],
    },
    items: {
      type: [saleItemSchema],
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
      required: [true, 'Selling rate is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validatePositiveDecimal,
        message: 'Selling rate must be greater than 0',
      },
    },
    total: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    labourRate: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Labour rate is required'],
      set: (v) => (v === undefined || v === null ? v : toDecimal128(v)),
      validate: {
        validator: validateNonNegativeDecimal,
        message: 'Labour rate must be 0 or greater',
      },
    },
    labourAmount: {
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

saleSchema.index({ date: -1, createdAt: -1 });
saleSchema.index({ partyName: 1 });
saleSchema.index({ itemName: 1 });
saleSchema.index({ 'items.itemName': 1 });
saleSchema.index({ date: -1, partyName: 1 });

saleSchema.pre('validate', function computeSaleTotals(next) {
  try {
    if (Array.isArray(this.items) && this.items.length > 0) {
      let sumWeight = new Decimal(0);
      let sumTotal = new Decimal(0);
      let sumLabour = new Decimal(0);
      const names = [];

      for (const item of this.items) {
        if (item.weight !== undefined && item.rate !== undefined) {
          const itemTotal = multiplyMoney(item.weight, item.rate);
          item.total = toDecimal128(itemTotal, 0);
          sumWeight = sumWeight.plus(toDecimal(item.weight));
          sumTotal = sumTotal.plus(itemTotal);
        }
        if (item.weight !== undefined && item.labourRate !== undefined) {
          const itemLabour = multiplyMoney(item.weight, item.labourRate);
          item.labourAmount = toDecimal128(itemLabour, 0);
          sumLabour = sumLabour.plus(itemLabour);
        }
        if (item.itemName) names.push(item.itemName.trim());
      }

      const roundedTotal = roundMoney(sumTotal);
      const roundedLabour = roundMoney(sumLabour);

      this.weight = toDecimal128(sumWeight);
      this.total = toDecimal128(roundedTotal, 0);
      this.labourAmount = toDecimal128(roundedLabour, 0);
      this.itemName = names.join(', ');

      if (this.items.length === 1) {
        this.rate = this.items[0].rate;
        this.labourRate = this.items[0].labourRate;
      } else if (sumWeight.gt(0)) {
        this.rate = toDecimal128(roundMoney(roundedTotal.div(sumWeight)), 0);
        this.labourRate = toDecimal128(
          roundMoney(roundedLabour.div(sumWeight)),
          0
        );
      }
    } else {
      if (this.weight !== undefined && this.rate !== undefined) {
        this.total = toDecimal128(multiplyMoney(this.weight, this.rate), 0);
      }
      if (this.weight !== undefined && this.labourRate !== undefined) {
        this.labourAmount = toDecimal128(
          multiplyMoney(this.weight, this.labourRate),
          0
        );
      }
      if (
        this.itemName &&
        this.weight !== undefined &&
        this.rate !== undefined &&
        this.labourRate !== undefined
      ) {
        this.items = [
          {
            itemName: this.itemName,
            weight: this.weight,
            rate: this.rate,
            total: this.total,
            labourRate: this.labourRate,
            labourAmount: this.labourAmount,
          },
        ];
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

saleSchema.pre('findOneAndUpdate', async function recomputeOnUpdate(next) {
  try {
    const update = this.getUpdate() || {};
    const target = update.$set || update;

    delete update.total;
    delete update.labourAmount;
    if (update.$set) {
      delete update.$set.total;
      delete update.$set.labourAmount;
    }

    if (
      target.weight !== undefined ||
      target.rate !== undefined ||
      target.labourRate !== undefined
    ) {
      const existing = await this.model.findOne(this.getQuery()).lean();
      if (existing) {
        const nextWeight = target.weight ?? existing.weight;
        const nextRate = target.rate ?? existing.rate;
        const nextLabourRate = target.labourRate ?? existing.labourRate;

        const computedTotal = toDecimal128(
          multiplyMoney(nextWeight, nextRate),
          0
        );
        const computedLabour = toDecimal128(
          multiplyMoney(nextWeight, nextLabourRate),
          0
        );

        if (update.$set) {
          update.$set.total = computedTotal;
          update.$set.labourAmount = computedLabour;
        } else {
          update.total = computedTotal;
          update.labourAmount = computedLabour;
        }
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

applyDecimalSerialization(saleSchema, [
  'weight',
  'rate',
  'total',
  'labourRate',
  'labourAmount',
]);

export const Sale = mongoose.model('Sale', saleSchema);
