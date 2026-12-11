import { Expense } from '../models/Expense.js';
import { ApiError } from '../utils/ApiError.js';
import { toDecimal128, toMoneyNumber } from '../utils/financial.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  buildDateRangeFilter,
  buildSearchFilter,
  escapeRegex,
  parseSort,
} from '../utils/queryBuilder.js';

const EXPENSE_SORT_FIELDS = ['date', 'expenseName', 'amount', 'createdAt'];

/**
 * Builds a MongoDB filter object from Expense list/summary/export query params.
 * @param {Record<string, unknown>} query
 */
export function buildExpenseFilter(query = {}) {
  const conditions = [];

  const searchFilter = buildSearchFilter(query.search, ['expenseName']);
  if (searchFilter) conditions.push(searchFilter);

  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });
  if (dateFilter) conditions.push(dateFilter);

  if (typeof query.expenseName === 'string' && query.expenseName.trim()) {
    conditions.push({
      expenseName: new RegExp(`^${escapeRegex(query.expenseName.trim())}$`, 'i'),
    });
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

async function hasPotentialDuplicateExpense({
  date,
  expenseName,
  amount,
  excludeId,
}) {
  const query = {
    date,
    expenseName: new RegExp(`^${escapeRegex(expenseName)}$`, 'i'),
    amount: toDecimal128(amount, 2),
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const existing = await Expense.exists(query);
  return Boolean(existing);
}

/**
 * Computes total amount, count, and expense-wise breakdown across the complete filtered dataset.
 * @param {Record<string, unknown>} query
 */
export async function getExpenseSummary(query = {}) {
  const filter = buildExpenseFilter(query);

  const [totalsAgg, breakdownAgg] = await Promise.all([
    Expense.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$expenseName',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalAmount: -1, _id: 1 } },
    ]),
  ]);

  const totals = totalsAgg[0];

  return {
    totalAmount: totals ? toMoneyNumber(totals.totalAmount) : 0,
    count: totals ? totals.count : 0,
    breakdown: breakdownAgg.map((item) => ({
      expenseName: item._id,
      totalAmount: toMoneyNumber(item.totalAmount),
      count: item.count,
    })),
  };
}

export async function createExpense(payload) {
  const duplicateWarning = await hasPotentialDuplicateExpense(payload);

  const expense = new Expense({
    date: payload.date,
    expenseName: payload.expenseName,
    amount: payload.amount,
  });

  await expense.save();

  return {
    expense: expense.toJSON(),
    duplicateWarning,
  };
}

export async function listExpenses(query = {}) {
  const filter = buildExpenseFilter(query);
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, EXPENSE_SORT_FIELDS, { date: -1, createdAt: -1 });

  const [docs, totalRecords, summary] = await Promise.all([
    Expense.find(filter).sort(sort).skip(skip).limit(limit),
    Expense.countDocuments(filter),
    getExpenseSummary(query),
  ]);

  return {
    records: docs.map((doc) => doc.toJSON()),
    pagination: buildPaginationMeta(totalRecords, page, limit),
    summary,
  };
}

export async function getExpenseSuggestions() {
  const expenseNames = await Expense.distinct('expenseName');

  const sorted = expenseNames
    .filter((val) => typeof val === 'string' && val.trim().length > 0)
    .sort((a, b) => a.localeCompare(b));

  return {
    expenseNames: sorted,
  };
}

export async function getExpenseById(id) {
  const expense = await Expense.findById(id);
  if (!expense) {
    throw new ApiError(404, 'Expense record not found');
  }
  return expense.toJSON();
}

export async function updateExpense(id, payload) {
  const expense = await Expense.findById(id);
  if (!expense) {
    throw new ApiError(404, 'Expense record not found');
  }

  if (payload.date !== undefined) expense.date = payload.date;
  if (payload.expenseName !== undefined) expense.expenseName = payload.expenseName;
  if (payload.amount !== undefined) expense.amount = payload.amount;

  await expense.save();

  const duplicateWarning = await hasPotentialDuplicateExpense({
    date: expense.date,
    expenseName: expense.expenseName,
    amount: expense.amount,
    excludeId: expense._id,
  });

  return {
    expense: expense.toJSON(),
    duplicateWarning,
  };
}

export async function deleteExpense(id) {
  const deleted = await Expense.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Expense record not found');
  }
  return deleted.toJSON();
}

/**
 * Generates an Excel (.xlsx) buffer for all filtered Expense records.
 * @param {Record<string, unknown>} query
 * @returns {Promise<Buffer>}
 */
export async function exportExpensesExcel(query = {}) {
  const { exportReportExcel } = await import('./report.service.js');
  return exportReportExcel({ ...query, reportType: 'expense' });
}
