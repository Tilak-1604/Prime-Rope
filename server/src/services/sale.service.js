import { Sale } from '../models/Sale.js';
import { ApiError } from '../utils/ApiError.js';
import { decimal128ToNumber, toDecimal128, toMoneyNumber } from '../utils/financial.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  buildDateRangeFilter,
  buildSearchFilter,
  escapeRegex,
  parseSort,
} from '../utils/queryBuilder.js';

const SALE_SORT_FIELDS = [
  'date',
  'partyName',
  'itemName',
  'weight',
  'rate',
  'total',
  'labourRate',
  'labourAmount',
  'createdAt',
];

/**
 * Builds a MongoDB filter object from Sale list/summary/export query params.
 * @param {Record<string, unknown>} query
 */
export function buildSaleFilter(query = {}) {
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

async function hasPotentialDuplicateSale({
  date,
  partyName,
  itemName,
  weight,
  items,
  excludeId,
}) {
  const first = Array.isArray(items) && items.length > 0 ? items[0] : null;
  const effectiveItem = first ? items.map((i) => i.itemName).join(', ') : itemName;
  const effectiveWeight = first
    ? items.reduce((acc, i) => acc + Number(i.weight), 0)
    : weight;

  if (!effectiveItem || effectiveWeight === undefined) {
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

  const existing = await Sale.exists(query);
  return Boolean(existing);
}

/**
 * Computes summary totals across the complete filtered Sale dataset.
 * @param {Record<string, unknown>} query
 */
export async function getSaleSummary(query = {}) {
  const filter = buildSaleFilter(query);

  const [agg] = await Sale.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        totalSalesAmount: { $sum: '$total' },
        totalWeight: { $sum: '$weight' },
        totalLabourAmount: { $sum: '$labourAmount' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (!agg) {
    return {
      totalSalesAmount: 0,
      totalWeight: 0,
      totalLabourAmount: 0,
      count: 0,
    };
  }

  return {
    totalSalesAmount: toMoneyNumber(agg.totalSalesAmount),
    totalWeight: decimal128ToNumber(agg.totalWeight) ?? 0,
    totalLabourAmount: toMoneyNumber(agg.totalLabourAmount),
    count: agg.count,
  };
}

export async function createSale(payload) {
  const duplicateWarning = await hasPotentialDuplicateSale(payload);

  const sale = new Sale({
    date: payload.date,
    billNo: payload.billNo || '',
    partyName: payload.partyName,
    ...(payload.items ? { items: payload.items } : {}),
    ...(payload.itemName !== undefined ? { itemName: payload.itemName } : {}),
    ...(payload.weight !== undefined ? { weight: payload.weight } : {}),
    ...(payload.rate !== undefined ? { rate: payload.rate } : {}),
    ...(payload.labourRate !== undefined
      ? { labourRate: payload.labourRate }
      : {}),
  });

  await sale.save();

  return {
    sale: sale.toJSON(),
    duplicateWarning,
  };
}

export async function listSales(query = {}) {
  const filter = buildSaleFilter(query);
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SALE_SORT_FIELDS, { date: -1, createdAt: -1 });

  const [docs, totalRecords, summary] = await Promise.all([
    Sale.find(filter).sort(sort).skip(skip).limit(limit),
    Sale.countDocuments(filter),
    getSaleSummary(query),
  ]);

  return {
    records: docs.map((doc) => doc.toJSON()),
    pagination: buildPaginationMeta(totalRecords, page, limit),
    summary,
  };
}

export async function getSaleSuggestions() {
  const [partyNames, topItemNames, nestedItemNames] = await Promise.all([
    Sale.distinct('partyName'),
    Sale.distinct('itemName'),
    Sale.distinct('items.itemName'),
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

export async function getSaleById(id) {
  const sale = await Sale.findById(id);
  if (!sale) {
    throw new ApiError(404, 'Sale record not found');
  }
  return sale.toJSON();
}

export async function updateSale(id, payload) {
  const sale = await Sale.findById(id);
  if (!sale) {
    throw new ApiError(404, 'Sale record not found');
  }

  if (payload.date !== undefined) sale.date = payload.date;
  if (payload.billNo !== undefined) sale.billNo = payload.billNo;
  if (payload.partyName !== undefined) sale.partyName = payload.partyName;

  if (payload.items !== undefined) {
    sale.items = payload.items;
  } else {
    if (payload.itemName !== undefined) sale.itemName = payload.itemName;
    if (payload.weight !== undefined) sale.weight = payload.weight;
    if (payload.rate !== undefined) sale.rate = payload.rate;
    if (payload.labourRate !== undefined) sale.labourRate = payload.labourRate;
    if (
      payload.itemName !== undefined ||
      payload.weight !== undefined ||
      payload.rate !== undefined ||
      payload.labourRate !== undefined
    ) {
      sale.items = [
        {
          itemName: sale.itemName,
          weight: sale.weight,
          rate: sale.rate,
          total: sale.total,
          labourRate: sale.labourRate,
          labourAmount: sale.labourAmount,
        },
      ];
    }
  }

  await sale.save();

  const duplicateWarning = await hasPotentialDuplicateSale({
    date: sale.date,
    partyName: sale.partyName,
    itemName: sale.itemName,
    weight: sale.weight,
    rate: sale.rate,
    labourRate: sale.labourRate,
    excludeId: sale._id,
  });

  return {
    sale: sale.toJSON(),
    duplicateWarning,
  };
}

export async function deleteSale(id) {
  const deleted = await Sale.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Sale record not found');
  }
  return deleted.toJSON();
}

/**
 * Generates an Excel (.xlsx) buffer for all filtered Sale records.
 * @param {Record<string, unknown>} query
 * @returns {Promise<Buffer>}
 */
export async function exportSalesExcel(query = {}) {
  const { exportReportExcel } = await import('./report.service.js');
  return exportReportExcel({ ...query, reportType: 'sales' });
}
