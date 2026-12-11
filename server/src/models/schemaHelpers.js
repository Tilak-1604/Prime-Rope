import { decimal128ToNumber } from '../utils/financial.js';

/**
 * Configures clean JSON/Object serialization for Mongoose schemas using Decimal128,
 * including nested `items` subdocuments for multi-item purchases and sales.
 * @param {import('mongoose').Schema} schema
 * @param {string[]} decimalFields
 */
export function applyDecimalSerialization(schema, decimalFields = []) {
  const convertFields = (obj) => {
    for (const field of decimalFields) {
      if (obj[field] !== undefined && obj[field] !== null) {
        obj[field] = decimal128ToNumber(obj[field]);
      }
    }
  };

  const transform = (_doc, ret) => {
    delete ret.__v;
    convertFields(ret);
    if (Array.isArray(ret.items)) {
      ret.items = ret.items.map((item) => {
        const copy = { ...item };
        convertFields(copy);
        return copy;
      });
    }
    return ret;
  };

  schema.set('toJSON', { transform });
  schema.set('toObject', { transform });
}
