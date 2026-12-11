import Decimal from 'decimal.js';
import { Sale } from '../models/Sale.js';
import { Withdrawal } from '../models/Withdrawal.js';
import { ApiError } from '../utils/ApiError.js';
import { getISTDateRange } from '../utils/date.js';
import {
  calculateKarigarBalance,
  decimal128ToNumber,
  roundMoney,
  toDecimal,
  toMoneyNumber,
} from '../utils/financial.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  buildDateRangeFilter,
  buildSearchFilter,
  parseSort,
} from '../utils/queryBuilder.js';

/**
 * Provisional business rule for Karigar Upad withdrawals exceeding pending balance.
 * Negative pending balance is treated as "Advance Paid" and requires explicit UI confirmation.
 */
export const KARIGAR_BALANCE_POLICY = Object.freeze({
  allowAdvanceWithdrawal: true,
  requireConfirmationOnAdvance: true,
});

const INCOME_SORT_FIELDS = [
  'date',
  'partyName',
  'itemName',
  'weight',
  'labourRate',
  'labourAmount',
  'createdAt',
];

const WITHDRAWAL_SORT_FIELDS = ['date', 'amount', 'createdAt'];

/**
 * Computes overall (all-time) single-karigar totals directly from Sales and Withdrawals.
 */
export async function getOverallKarigarSummary(options = {}) {
  const { excludeWithdrawalId } = options;

  const withdrawalMatch = excludeWithdrawalId
    ? { _id: { $ne: excludeWithdrawalId } }
    : {};

  const [salesAgg, withdrawalsAgg] = await Promise.all([
    Sale.aggregate([
      {
        $group: {
          _id: null,
          totalLabourIncome: { $sum: '$labourAmount' },
          totalProductionWeight: { $sum: '$weight' },
          salesCount: { $sum: 1 },
        },
      },
    ]),
    Withdrawal.aggregate([
      ...(Object.keys(withdrawalMatch).length ? [{ $match: withdrawalMatch }] : []),
      {
        $group: {
          _id: null,
          totalUpad: { $sum: '$amount' },
          withdrawalCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const s = salesAgg[0];
  const w = withdrawalsAgg[0];

  const totalLabourIncome = s ? toMoneyNumber(s.totalLabourIncome) : 0;
  const totalProductionWeight = s
    ? decimal128ToNumber(s.totalProductionWeight) ?? 0
    : 0;
  const totalUpad = w ? toMoneyNumber(w.totalUpad) : 0;
  const pendingBalance = calculateKarigarBalance(totalLabourIncome, totalUpad);

  return {
    totalProductionWeight,
    totalLabourIncome,
    totalUpad,
    pendingBalance,
    advancePaid: pendingBalance < 0 ? toMoneyNumber(Math.abs(pendingBalance)) : 0,
    salesCount: s ? s.salesCount : 0,
    withdrawalCount: w ? w.withdrawalCount : 0,
  };
}

/**
 * Computes opening balance strictly before `startDate` (or 0 if no start bound).
 */
async function getOpeningBalanceBefore(startDate) {
  if (!startDate) return 0;

  const [salesBefore, withdrawalsBefore] = await Promise.all([
    Sale.aggregate([
      { $match: { date: { $lt: startDate } } },
      { $group: { _id: null, total: { $sum: '$labourAmount' } } },
    ]),
    Withdrawal.aggregate([
      { $match: { date: { $lt: startDate } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const incomeBefore = salesBefore[0] ? toMoneyNumber(salesBefore[0].total) : 0;
  const upadBefore = withdrawalsBefore[0]
    ? toMoneyNumber(withdrawalsBefore[0].total)
    : 0;

  return calculateKarigarBalance(incomeBefore, upadBefore);
}

/**
 * Returns karigar summary: always includes overall balances, plus period balances when filtered.
 */
export async function getKarigarSummary(query = {}) {
  const overall = await getOverallKarigarSummary();
  const { start, end } = getISTDateRange(
    query.datePreset || (query.startDate || query.endDate ? 'custom' : 'all_time'),
    {
      startDate: query.startDate,
      endDate: query.endDate,
    }
  );

  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });

  const [openingBalance, periodSalesAgg, periodWithdrawalsAgg] =
    await Promise.all([
      getOpeningBalanceBefore(start),
      Sale.aggregate([
        ...(dateFilter ? [{ $match: dateFilter }] : []),
        {
          $group: {
            _id: null,
            income: { $sum: '$labourAmount' },
            productionWeight: { $sum: '$weight' },
            count: { $sum: 1 },
          },
        },
      ]),
      Withdrawal.aggregate([
        ...(dateFilter ? [{ $match: dateFilter }] : []),
        {
          $group: {
            _id: null,
            upad: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  const ps = periodSalesAgg[0];
  const pw = periodWithdrawalsAgg[0];

  const periodIncome = ps ? toMoneyNumber(ps.income) : 0;
  const periodUpad = pw ? toMoneyNumber(pw.upad) : 0;
  const periodProductionWeight = ps
    ? decimal128ToNumber(ps.productionWeight) ?? 0
    : 0;
  const closingBalance = roundMoney(
    toDecimal(openingBalance).plus(toDecimal(periodIncome)).minus(toDecimal(periodUpad))
  ).toNumber();

  return {
    overall,
    period: {
      hasDateFilter: Boolean(start || end),
      openingBalance,
      income: periodIncome,
      upad: periodUpad,
      closingBalance,
      productionWeight: periodProductionWeight,
      salesCount: ps ? ps.count : 0,
      withdrawalCount: pw ? pw.count : 0,
    },
  };
}

/**
 * Derives karigar income history directly from Sales records.
 */
export async function getKarigarIncome(query = {}) {
  const conditions = [];
  const searchFilter = buildSearchFilter(query.search, ['partyName', 'itemName']);
  if (searchFilter) conditions.push(searchFilter);

  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });
  if (dateFilter) conditions.push(dateFilter);

  const filter =
    conditions.length === 0
      ? {}
      : conditions.length === 1
      ? conditions[0]
      : { $and: conditions };

  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, INCOME_SORT_FIELDS, { date: -1, createdAt: -1 });

  const [docs, totalRecords, aggList] = await Promise.all([
    Sale.find(filter).sort(sort).skip(skip).limit(limit),
    Sale.countDocuments(filter),
    Sale.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalProductionWeight: { $sum: '$weight' },
          totalLabourIncome: { $sum: '$labourAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const agg = aggList[0];

  return {
    records: docs.map((doc) => {
      const s = doc.toJSON();
      return {
        _id: s._id,
        date: s.date,
        partyName: s.partyName,
        itemName: s.itemName,
        weight: s.weight,
        labourRate: s.labourRate,
        labourAmount: s.labourAmount,
        createdAt: s.createdAt,
      };
    }),
    pagination: buildPaginationMeta(totalRecords, page, limit),
    summary: {
      totalProductionWeight: agg
        ? decimal128ToNumber(agg.totalProductionWeight) ?? 0
        : 0,
      totalLabourIncome: agg ? toMoneyNumber(agg.totalLabourIncome) : 0,
      count: agg ? agg.count : 0,
    },
  };
}

/**
 * Builds the chronological combined ledger (Sales income + Upad withdrawals)
 * with deterministic ordering and accurate running balances.
 */
export async function getKarigarLedger(query = {}) {
  const { start, end } = getISTDateRange(
    query.datePreset || (query.startDate || query.endDate ? 'custom' : 'all_time'),
    {
      startDate: query.startDate,
      endDate: query.endDate,
    }
  );

  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });

  const searchFilter = buildSearchFilter(query.search, ['partyName', 'itemName']);
  const saleFilter =
    dateFilter && searchFilter
      ? { $and: [dateFilter, searchFilter] }
      : dateFilter || searchFilter || {};

  // Note: If search text is entered, withdrawals don't have party/item names;
  // keep withdrawals when transactionType !== 'income' and search is empty.
  const hasSearch = Boolean(typeof query.search === 'string' && query.search.trim());

  const [overall, openingBalance, salesDocs, withdrawalDocs] = await Promise.all([
    getOverallKarigarSummary(),
    getOpeningBalanceBefore(start),
    Sale.find(saleFilter).sort({ date: 1, createdAt: 1, _id: 1 }),
    hasSearch
      ? Promise.resolve([])
      : Withdrawal.find(dateFilter || {}).sort({ date: 1, createdAt: 1, _id: 1 }),
  ]);

  const combined = [];

  for (const doc of salesDocs) {
    const s = doc.toJSON();
    combined.push({
      _id: `sale_${s._id}`,
      sourceId: s._id,
      date: s.date,
      createdAt: s.createdAt,
      transactionType: 'income',
      typeOrder: 0,
      description: `${s.partyName} — ${s.itemName} (${s.weight} kg × ₹${s.labourRate})`,
      income: s.labourAmount,
      upad: 0,
    });
  }

  for (const doc of withdrawalDocs) {
    const w = doc.toJSON();
    combined.push({
      _id: `upad_${w._id}`,
      sourceId: w._id,
      date: w.date,
      createdAt: w.createdAt,
      transactionType: 'upad',
      typeOrder: 1,
      description: 'Upad Withdrawal',
      income: 0,
      upad: w.amount,
    });
  }

  // Deterministic chronological ordering: date ASC -> createdAt ASC -> income before upad -> _id ASC
  combined.sort((a, b) => {
    const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (dateDiff !== 0) return dateDiff;

    const createdDiff =
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (createdDiff !== 0) return createdDiff;

    if (a.typeOrder !== b.typeOrder) return a.typeOrder - b.typeOrder;

    return String(a.sourceId).localeCompare(String(b.sourceId));
  });

  let runningDec = new Decimal(openingBalance);
  let periodIncomeDec = new Decimal(0);
  let periodUpadDec = new Decimal(0);

  const ledgerWithBalances = combined.map((entry) => {
    if (entry.transactionType === 'income') {
      runningDec = runningDec.plus(toDecimal(entry.income));
      periodIncomeDec = periodIncomeDec.plus(toDecimal(entry.income));
    } else {
      runningDec = runningDec.minus(toDecimal(entry.upad));
      periodUpadDec = periodUpadDec.plus(toDecimal(entry.upad));
    }

    return {
      _id: entry._id,
      sourceId: entry.sourceId,
      date: entry.date,
      transactionType: entry.transactionType,
      description: entry.description,
      income: entry.income,
      upad: entry.upad,
      runningBalance: roundMoney(runningDec).toNumber(),
    };
  });

  const periodIncome = roundMoney(periodIncomeDec).toNumber();
  const periodUpad = roundMoney(periodUpadDec).toNumber();
  const closingBalance = roundMoney(
    toDecimal(openingBalance).plus(periodIncomeDec).minus(periodUpadDec)
  ).toNumber();

  const txType = query.transactionType || 'all';
  const filteredEntries =
    txType === 'all'
      ? ledgerWithBalances
      : ledgerWithBalances.filter((item) => item.transactionType === txType);

  const sortOrder =
    typeof query.sortOrder === 'string' && query.sortOrder.toLowerCase() === 'asc'
      ? 'asc'
      : 'desc';

  const orderedEntries =
    sortOrder === 'asc' ? filteredEntries : [...filteredEntries].reverse();

  const { page, limit, skip } = parsePagination(query);
  const paginatedRecords = orderedEntries.slice(skip, skip + limit);

  return {
    records: paginatedRecords,
    allFilteredRecords: orderedEntries,
    pagination: buildPaginationMeta(orderedEntries.length, page, limit),
    overall,
    period: {
      hasDateFilter: Boolean(start || end),
      openingBalance,
      income: periodIncome,
      upad: periodUpad,
      closingBalance,
    },
  };
}

// --- Withdrawal (Upad) CRUD ---

export async function listWithdrawals(query = {}) {
  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });
  const filter = dateFilter || {};

  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, WITHDRAWAL_SORT_FIELDS, {
    date: -1,
    createdAt: -1,
  });

  const [docs, totalRecords, aggList] = await Promise.all([
    Withdrawal.find(filter).sort(sort).skip(skip).limit(limit),
    Withdrawal.countDocuments(filter),
    Withdrawal.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalUpad: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const agg = aggList[0];

  return {
    records: docs.map((doc) => doc.toJSON()),
    pagination: buildPaginationMeta(totalRecords, page, limit),
    summary: {
      totalUpad: agg ? toMoneyNumber(agg.totalUpad) : 0,
      count: agg ? agg.count : 0,
    },
  };
}

export async function createWithdrawal(payload) {
  const beforeSummary = await getOverallKarigarSummary();
  const pendingBefore = beforeSummary.pendingBalance;
  const remainingAfter = calculateKarigarBalance(pendingBefore, payload.amount);
  const exceedsPendingBalance = remainingAfter < 0;

  if (exceedsPendingBalance && !KARIGAR_BALANCE_POLICY.allowAdvanceWithdrawal) {
    throw new ApiError(
      400,
      'Withdrawal amount exceeds available pending karigar balance'
    );
  }

  const withdrawal = new Withdrawal({
    date: payload.date,
    amount: payload.amount,
  });
  await withdrawal.save();

  return {
    withdrawal: withdrawal.toJSON(),
    meta: {
      exceedsPendingBalance,
      pendingBalanceBefore: pendingBefore,
      remainingBalanceAfter: remainingAfter,
      advancePaidAmount: exceedsPendingBalance
        ? toMoneyNumber(Math.abs(remainingAfter))
        : 0,
    },
  };
}

export async function getWithdrawalById(id) {
  const withdrawal = await Withdrawal.findById(id);
  if (!withdrawal) {
    throw new ApiError(404, 'Withdrawal record not found');
  }
  return withdrawal.toJSON();
}

export async function updateWithdrawal(id, payload) {
  const withdrawal = await Withdrawal.findById(id);
  if (!withdrawal) {
    throw new ApiError(404, 'Withdrawal record not found');
  }

  if (payload.date !== undefined) withdrawal.date = payload.date;
  if (payload.amount !== undefined) withdrawal.amount = payload.amount;

  const beforeSummary = await getOverallKarigarSummary({
    excludeWithdrawalId: withdrawal._id,
  });
  const pendingBefore = beforeSummary.pendingBalance;
  const nextAmount = toMoneyNumber(withdrawal.amount);
  const remainingAfter = calculateKarigarBalance(pendingBefore, nextAmount);
  const exceedsPendingBalance = remainingAfter < 0;

  await withdrawal.save();

  return {
    withdrawal: withdrawal.toJSON(),
    meta: {
      exceedsPendingBalance,
      pendingBalanceBefore: pendingBefore,
      remainingBalanceAfter: remainingAfter,
      advancePaidAmount: exceedsPendingBalance
        ? toMoneyNumber(Math.abs(remainingAfter))
        : 0,
    },
  };
}

export async function deleteWithdrawal(id) {
  const deleted = await Withdrawal.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Withdrawal record not found');
  }
  return deleted.toJSON();
}

/**
 * Exports Karigar Income, Upad, or Complete Ledger to Excel (.xlsx).
 */
export async function exportKarigarExcel(query = {}) {
  const { exportReportExcel } = await import('./report.service.js');
  const tab = query.tab || 'ledger';
  const reportType =
    tab === 'income'
      ? 'karigar_income'
      : tab === 'upad'
      ? 'karigar_upad'
      : 'karigar_ledger';
  return exportReportExcel({ ...query, reportType });
}
