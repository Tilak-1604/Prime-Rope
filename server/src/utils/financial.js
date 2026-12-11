import Decimal from 'decimal.js';
import mongoose from 'mongoose';

/**
 * Financial Arithmetic Utilities
 *
 * Uses Decimal.js (precision 20, ROUND_HALF_UP) to eliminate IEEE-754
 * floating-point drift in weights, rates, totals, and ledger balances.
 *
 * Documented Rounding Rule:
 * - All monetary amounts (totals, expenses, labour amounts, withdrawals,
 *   aggregated sums, balances, and surplus) are rounded to the nearest whole rupee
 *   (0 decimal places) using standard commercial half-up rounding (ROUND_HALF_UP:
 *   .5 and above rounds up by 1, below .5 drops the decimal).
 * - Weights and unit rates preserve input decimal precision in Decimal128 storage.
 */

Decimal.set({
  precision: 20,
  rounding: Decimal.ROUND_HALF_UP,
});

const NUMERIC_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/**
 * Converts a number, numeric string, Decimal, or Mongoose Decimal128 into a Decimal.
 * Rejects NaN, Infinity, booleans, empty strings, and non-numeric inputs.
 * @param {unknown} value
 * @returns {Decimal}
 */
export function toDecimal(value) {
  if (value instanceof Decimal) {
    if (!value.isFinite()) {
      throw new Error('Numeric value must be finite');
    }
    return value;
  }

  if (
    value !== null &&
    typeof value === 'object' &&
    (value._bsontype === 'Decimal128' ||
      value instanceof mongoose.Types.Decimal128)
  ) {
    return new Decimal(value.toString());
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Numeric value must be finite');
    }
    return new Decimal(value);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || !NUMERIC_PATTERN.test(trimmed)) {
      throw new Error(`Invalid numeric value: "${value}"`);
    }
    const dec = new Decimal(trimmed);
    if (!dec.isFinite()) {
      throw new Error('Numeric value must be finite');
    }
    return dec;
  }

  throw new Error('Invalid numeric value');
}

/**
 * Rounds a numeric value to the nearest whole rupee (0 decimal places) using ROUND_HALF_UP.
 * @param {unknown} value
 * @returns {Decimal}
 */
export function roundMoney(value) {
  return toDecimal(value).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
}

/**
 * Converts a numeric value to a whole-rupee JS number.
 * @param {unknown} value
 * @returns {number}
 */
export function toMoneyNumber(value) {
  return roundMoney(value).toNumber();
}

/**
 * Converts a numeric value to a Mongoose Decimal128 instance.
 * @param {unknown} value
 * @param {number | undefined} [decimalPlaces]
 * @returns {mongoose.Types.Decimal128}
 */
export function toDecimal128(value, decimalPlaces = undefined) {
  const dec = toDecimal(value);
  const str =
    typeof decimalPlaces === 'number'
      ? dec.toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP).toFixed(decimalPlaces)
      : dec.toString();
  return mongoose.Types.Decimal128.fromString(str);
}

/**
 * Serializes a Decimal128 (or numeric value) to a plain JS number.
 * @param {unknown} value
 * @returns {number | null}
 */
export function decimal128ToNumber(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return toDecimal(value).toNumber();
}

/**
 * Multiplies two decimal values and rounds the monetary result to 2 decimal places.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {Decimal}
 */
export function multiplyMoney(a, b) {
  return roundMoney(toDecimal(a).times(toDecimal(b)));
}

/**
 * Sums an array of monetary values accurately and rounds to 2 decimal places.
 * @param {Array<unknown>} values
 * @returns {Decimal}
 */
export function sumMoney(values = []) {
  const total = values.reduce(
    (acc, current) => acc.plus(toDecimal(current)),
    new Decimal(0)
  );
  return roundMoney(total);
}

/**
 * Subtracts b from a accurately and rounds to 2 decimal places.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {Decimal}
 */
export function subtractMoney(a, b) {
  return roundMoney(toDecimal(a).minus(toDecimal(b)));
}

/**
 * Purchase Total = Weight × Rate (rounded to 2 decimal places)
 * @param {unknown} weight
 * @param {unknown} rate
 * @returns {number}
 */
export function calculatePurchaseTotal(weight, rate) {
  return multiplyMoney(weight, rate).toNumber();
}

/**
 * Sales Total = Weight × Selling Rate
 * Labour Amount = Weight × Labour Rate
 * Both rounded to 2 decimal places.
 * @param {unknown} weight
 * @param {unknown} rate
 * @param {unknown} labourRate
 * @returns {{ total: number, labourAmount: number }}
 */
export function calculateSaleAmounts(weight, rate, labourRate) {
  return {
    total: multiplyMoney(weight, rate).toNumber(),
    labourAmount: multiplyMoney(weight, labourRate).toNumber(),
  };
}

/**
 * Pending Balance = Total Labour Income − Total Upad
 * @param {unknown} totalLabourIncome
 * @param {unknown} totalUpad
 * @returns {number}
 */
export function calculateKarigarBalance(totalLabourIncome, totalUpad) {
  return subtractMoney(totalLabourIncome, totalUpad).toNumber();
}

/**
 * Estimated Business Surplus = Total Sales − Total Purchase − Total Expense − Total Labour Cost
 * Note: Karigar withdrawals (Upad) are NOT subtracted again because labour cost is already included.
 * @param {{ totalSales: unknown, totalPurchase: unknown, totalExpense: unknown, totalLabourCost: unknown }} totals
 * @returns {number}
 */
export function calculateEstimatedSurplus({
  totalSales = 0,
  totalPurchase = 0,
  totalExpense = 0,
  totalLabourCost = 0,
}) {
  return roundMoney(
    toDecimal(totalSales)
      .minus(toDecimal(totalPurchase))
      .minus(toDecimal(totalExpense))
      .minus(toDecimal(totalLabourCost))
  ).toNumber();
}
