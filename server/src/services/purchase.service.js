import { Purchase } from '../models/Purchase.js';
import { ApiError } from '../utils/ApiError.js';
import { decimal128ToNumber, toDecimal128, toMoneyNumber } from '../utils/financial.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  buildDateRangeFilter,
  buildSearchFilter,
  escapeRegex,
  parseSort,
} from '../utils/queryBuilder.js';

const PURCHASE_SORT_FIELDS = [
  'date',
  'partyName',
  'itemName',
  'weight',
  'rate',
  'total',
  'createdAt',
];

/**
 * Builds a MongoDB filter object from Purchase list/summary/export query params.
 * @param {Record<string, unknown>} query
 */
export function buildPurchaseFilter(query = {}) {
  const conditions = [];

  const searchFilter = buildSearchFilter(query.search, [
    'partyName',
    'itemName',
    'items.itemName',
    'items.remark',
  ]);
  if (searchFilter) conditions.push(searchFilter);

  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });
  if (dateFilter) conditions.push(dateFilter);

  if (typeof query.partyName === 'string' && query.partyName.trim()) {
    conditions.push({
      partyName: new RegExp(`^${escapeRegex(query.partyName.trim())}$`, 'i'),
    });
  }

  if (typeof query.itemName === 'string' && query.itemName.trim()) {
    const itemRe = new RegExp(`^${escapeRegex(query.itemName.trim())}$`, 'i');
    conditions.push({
      $or: [{ itemName: itemRe }, { 'items.itemName': itemRe }],
    });
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

/**
 * Checks whether a matching purchase already exists on the same date, party, item, weight, and rate.
 * Returns a boolean warning flag without rejecting legitimate duplicate entries.
 */
async function hasPotentialDuplicatePurchase({
  date,
  partyName,
  itemName,
  weight,
  rate,
  items,
  excludeId,
}) {
  const first = Array.isArray(items) && items.length > 0 ? items[0] : null;
  const effectiveItem = first ? items.map((i) => i.itemName).join(', ') : itemName;
  const effectiveWeight = first
    ? items.reduce((acc, i) => acc + Number(i.weight), 0)
    : weight;
  const effectiveRate = first ? first.rate : rate;

  if (!effectiveItem || effectiveWeight === undefined || effectiveRate === undefined) {
    return false;
  }

  const query = {
    date,
    partyName: new RegExp(`^${escapeRegex(partyName)}$`, 'i'),
    itemName: new RegExp(`^${escapeRegex(effectiveItem)}$`, 'i'),
    weight: toDecimal128(effectiveWeight),
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const existing = await Purchase.exists(query);
  return Boolean(existing);
}

/**
 * Computes summary totals across the complete filtered Purchase dataset.
 * @param {Record<string, unknown>} query
 */
export async function getPurchaseSummary(query = {}) {
  const filter = buildPurchaseFilter(query);

  const [agg] = await Purchase.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: '$total' },
        totalWeight: { $sum: '$weight' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (!agg) {
    return {
      totalAmount: 0,
      totalWeight: 0,
      count: 0,
    };
  }

  return {
    totalAmount: toMoneyNumber(agg.totalAmount),
    totalWeight: decimal128ToNumber(agg.totalWeight) ?? 0,
    count: agg.count,
  };
}

export async function createPurchase(payload) {
  const duplicateWarning = await hasPotentialDuplicatePurchase(payload);

  const purchase = new Purchase({
    date: payload.date,
    partyName: payload.partyName,
    ...(payload.items ? { items: payload.items } : {}),
    ...(payload.itemName !== undefined ? { itemName: payload.itemName } : {}),
    ...(payload.weight !== undefined ? { weight: payload.weight } : {}),
    ...(payload.rate !== undefined ? { rate: payload.rate } : {}),
  });

  await purchase.save();

  return {
    purchase: purchase.toJSON(),
    duplicateWarning,
  };
}

export async function listPurchases(query = {}) {
  const filter = buildPurchaseFilter(query);
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, PURCHASE_SORT_FIELDS, { date: -1, createdAt: -1 });

  const [docs, totalRecords, summary] = await Promise.all([
    Purchase.find(filter).sort(sort).skip(skip).limit(limit),
    Purchase.countDocuments(filter),
    getPurchaseSummary(query),
  ]);

  return {
    records: docs.map((doc) => doc.toJSON()),
    pagination: buildPaginationMeta(totalRecords, page, limit),
    summary,
  };
}

export async function getPurchaseSuggestions() {
  const [partyNames, topItemNames, nestedItemNames] = await Promise.all([
    Purchase.distinct('partyName'),
    Purchase.distinct('itemName'),
    Purchase.distinct('items.itemName'),
  ]);

  const sortAlpha = (arr) =>
    Array.from(
      new Set(
        arr
          .filter((val) => typeof val === 'string' && val.trim().length > 0)
          .map((val) => val.trim())
      )
    ).sort((a, b) => a.localeCompare(b));

  return {
    partyNames: sortAlpha(partyNames),
    itemNames: sortAlpha([...nestedItemNames, ...topItemNames]),
  };
}

export async function getPurchaseById(id) {
  const purchase = await Purchase.findById(id);
  if (!purchase) {
    throw new ApiError(404, 'Purchase record not found');
  }
  return purchase.toJSON();
}

export async function updatePurchase(id, payload) {
  const purchase = await Purchase.findById(id);
  if (!purchase) {
    throw new ApiError(404, 'Purchase record not found');
  }

  if (payload.date !== undefined) purchase.date = payload.date;
  if (payload.partyName !== undefined) purchase.partyName = payload.partyName;

  if (payload.items !== undefined) {
    purchase.items = payload.items;
  } else {
    if (payload.itemName !== undefined) purchase.itemName = payload.itemName;
    if (payload.weight !== undefined) purchase.weight = payload.weight;
    if (payload.rate !== undefined) purchase.rate = payload.rate;
    // Clear nested items if single-item legacy fields were updated directly
    if (
      payload.itemName !== undefined ||
      payload.weight !== undefined ||
      payload.rate !== undefined
    ) {
      purchase.items = [
        {
          itemName: purchase.itemName,
          weight: purchase.weight,
          rate: purchase.rate,
          total: purchase.total,
        },
      ];
    }
  }

  await purchase.save();

  const duplicateWarning = await hasPotentialDuplicatePurchase({
    date: purchase.date,
    partyName: purchase.partyName,
    itemName: purchase.itemName,
    weight: purchase.weight,
    rate: purchase.rate,
    excludeId: purchase._id,
  });

  return {
    purchase: purchase.toJSON(),
    duplicateWarning,
  };
}

export async function deletePurchase(id) {
  const deleted = await Purchase.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Purchase record not found');
  }
  return deleted.toJSON();
}

/**
 * Generates an Excel (.xlsx) buffer for all filtered Purchase records.
 * @param {Record<string, unknown>} query
 * @returns {Promise<Buffer>}
 */
export async function exportPurchasesExcel(query = {}) {
  const { exportReportExcel } = await import('./report.service.js');
  return exportReportExcel({ ...query, reportType: 'purchase' });
}
