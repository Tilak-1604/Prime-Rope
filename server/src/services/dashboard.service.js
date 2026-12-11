import { Expense } from '../models/Expense.js';
import { Purchase } from '../models/Purchase.js';
import { Sale } from '../models/Sale.js';
import { Withdrawal } from '../models/Withdrawal.js';
import { BUSINESS_TIMEZONE } from '../utils/date.js';
import {
  calculateEstimatedSurplus,
  decimal128ToNumber,
  roundMoney,
  toDecimal,
  toMoneyNumber,
} from '../utils/financial.js';
import { buildDateRangeFilter } from '../utils/queryBuilder.js';
import { getOverallKarigarSummary } from './karigar.service.js';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatMonthLabel(ym) {
  const [yearStr, monthStr] = ym.split('-');
  const monthIndex = Number(monthStr) - 1;
  return `${MONTH_NAMES[monthIndex] || monthStr} ${yearStr}`;
}

function getPeriodFilter(query = {}) {
  return (
    buildDateRangeFilter({
      datePreset: query.datePreset || 'this_month',
      startDate: query.startDate,
      endDate: query.endDate,
    }) || {}
  );
}

/**
 * Returns period-filtered business metrics + separate all-time karigar pending balance.
 */
export async function getDashboardSummary(query = {}) {
  const dateMatch = getPeriodFilter(query);
  const matchStage = Object.keys(dateMatch).length ? [{ $match: dateMatch }] : [];

  const [purchaseAgg, saleAgg, expenseAgg, withdrawalAgg, overallKarigar] =
    await Promise.all([
      Purchase.aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$total' },
            totalWeight: { $sum: '$weight' },
            count: { $sum: 1 },
          },
        },
      ]),
      Sale.aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalSalesAmount: { $sum: '$total' },
            totalSoldWeight: { $sum: '$weight' },
            totalLabourCost: { $sum: '$labourAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      Withdrawal.aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      getOverallKarigarSummary(),
    ]);

  const p = purchaseAgg[0];
  const s = saleAgg[0];
  const e = expenseAgg[0];
  const w = withdrawalAgg[0];

  const totalPurchaseAmount = p ? toMoneyNumber(p.totalAmount) : 0;
  const totalPurchaseWeight = p ? decimal128ToNumber(p.totalWeight) ?? 0 : 0;
  const totalSalesAmount = s ? toMoneyNumber(s.totalSalesAmount) : 0;
  const totalSoldWeight = s ? decimal128ToNumber(s.totalSoldWeight) ?? 0 : 0;
  const totalLabourCost = s ? toMoneyNumber(s.totalLabourCost) : 0;
  const totalExpenseAmount = e ? toMoneyNumber(e.totalAmount) : 0;
  const totalKarigarUpad = w ? toMoneyNumber(w.totalAmount) : 0;

  // Estimated Business Surplus = Sales - Purchase - Expense - Labour Cost
  // Karigar Upad withdrawals are NOT subtracted again.
  const estimatedBusinessSurplus = calculateEstimatedSurplus({
    totalSales: totalSalesAmount,
    totalPurchase: totalPurchaseAmount,
    totalExpense: totalExpenseAmount,
    totalLabourCost,
  });

  return {
    period: {
      datePreset: query.datePreset || 'this_month',
      totalPurchaseAmount,
      totalPurchaseWeight,
      purchaseCount: p ? p.count : 0,
      totalSalesAmount,
      totalSoldWeight,
      salesCount: s ? s.count : 0,
      totalExpenseAmount,
      expenseCount: e ? e.count : 0,
      totalLabourCost,
      totalKarigarUpad,
      withdrawalCount: w ? w.count : 0,
      estimatedBusinessSurplus,
    },
    overallKarigar,
  };
}

/**
 * Returns monthly financial trends (purchases, sales, expenses, labourCost, estimatedSurplus)
 * grouped by Asia/Kolkata calendar month.
 */
export async function getDashboardTrends(query = {}) {
  const dateMatch = getPeriodFilter(query);
  const matchStage = Object.keys(dateMatch).length ? [{ $match: dateMatch }] : [];

  const monthExpr = {
    $dateToString: {
      format: '%Y-%m',
      date: '$date',
      timezone: BUSINESS_TIMEZONE,
    },
  };

  const [purchaseMonthly, saleMonthly, expenseMonthly] = await Promise.all([
    Purchase.aggregate([
      ...matchStage,
      {
        $group: {
          _id: monthExpr,
          purchases: { $sum: '$total' },
        },
      },
    ]),
    Sale.aggregate([
      ...matchStage,
      {
        $group: {
          _id: monthExpr,
          sales: { $sum: '$total' },
          labourCost: { $sum: '$labourAmount' },
        },
      },
    ]),
    Expense.aggregate([
      ...matchStage,
      {
        $group: {
          _id: monthExpr,
          expenses: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const monthMap = new Map();

  const ensureBucket = (ym) => {
    if (!monthMap.has(ym)) {
      monthMap.set(ym, {
        month: ym,
        label: formatMonthLabel(ym),
        purchases: 0,
        sales: 0,
        expenses: 0,
        labourCost: 0,
        estimatedSurplus: 0,
      });
    }
    return monthMap.get(ym);
  };

  for (const row of purchaseMonthly) {
    ensureBucket(row._id).purchases = toMoneyNumber(row.purchases);
  }
  for (const row of saleMonthly) {
    const bucket = ensureBucket(row._id);
    bucket.sales = toMoneyNumber(row.sales);
    bucket.labourCost = toMoneyNumber(row.labourCost);
  }
  for (const row of expenseMonthly) {
    ensureBucket(row._id).expenses = toMoneyNumber(row.expenses);
  }

  return Array.from(monthMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((bucket) => ({
      ...bucket,
      estimatedSurplus: calculateEstimatedSurplus({
        totalSales: bucket.sales,
        totalPurchase: bucket.purchases,
        totalExpense: bucket.expenses,
        totalLabourCost: bucket.labourCost,
      }),
    }));
}

/**
 * Returns expense distribution grouped by expenseName for the selected period.
 */
export async function getDashboardExpenseBreakdown(query = {}) {
  const dateMatch = getPeriodFilter(query);
  const matchStage = Object.keys(dateMatch).length ? [{ $match: dateMatch }] : [];

  const breakdownAgg = await Expense.aggregate([
    ...matchStage,
    {
      $group: {
        _id: '$expenseName',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { totalAmount: -1, _id: 1 } },
  ]);

  const grandTotalDec = breakdownAgg.reduce(
    (acc, item) => acc.plus(toDecimal(item.totalAmount)),
    toDecimal(0)
  );
  const grandTotal = roundMoney(grandTotalDec).toNumber();

  return {
    totalAmount: grandTotal,
    items: breakdownAgg.map((item) => {
      const amount = toMoneyNumber(item.totalAmount);
      const percentage =
        grandTotal > 0 ? Math.round((amount / grandTotal) * 1000) / 10 : 0;
      return {
        expenseName: item._id,
        totalAmount: amount,
        count: item.count,
        percentage,
      };
    }),
  };
}

/**
 * Returns recent transactions across Purchase, Sale, Expense, and Withdrawal (Upad).
 */
export async function getDashboardRecentTransactions(query = {}) {
  const limit = query.limit || 10;
  const dateMatch = getPeriodFilter(query);

  const [purchases, sales, expenses, withdrawals] = await Promise.all([
    Purchase.find(dateMatch).sort({ date: -1, createdAt: -1 }).limit(limit),
    Sale.find(dateMatch).sort({ date: -1, createdAt: -1 }).limit(limit),
    Expense.find(dateMatch).sort({ date: -1, createdAt: -1 }).limit(limit),
    Withdrawal.find(dateMatch).sort({ date: -1, createdAt: -1 }).limit(limit),
  ]);

  const combined = [
    ...purchases.map((doc) => {
      const p = doc.toJSON();
      return {
        _id: `purchase_${p._id}`,
        module: 'purchase',
        date: p.date,
        createdAt: p.createdAt,
        title: p.partyName,
        subtitle: `${p.itemName} · ${p.weight} kg`,
        amount: p.total,
      };
    }),
    ...sales.map((doc) => {
      const s = doc.toJSON();
      return {
        _id: `sale_${s._id}`,
        module: 'sale',
        date: s.date,
        createdAt: s.createdAt,
        title: s.partyName,
        subtitle: `${s.itemName} · ${s.weight} kg`,
        amount: s.total,
        labourAmount: s.labourAmount,
      };
    }),
    ...expenses.map((doc) => {
      const e = doc.toJSON();
      return {
        _id: `expense_${e._id}`,
        module: 'expense',
        date: e.date,
        createdAt: e.createdAt,
        title: e.expenseName,
        subtitle: 'Business Expense',
        amount: e.amount,
      };
    }),
    ...withdrawals.map((doc) => {
      const w = doc.toJSON();
      return {
        _id: `upad_${w._id}`,
        module: 'upad',
        date: w.date,
        createdAt: w.createdAt,
        title: 'Karigar Upad',
        subtitle: 'Withdrawal',
        amount: w.amount,
      };
    }),
  ];

  combined.sort((a, b) => {
    const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (dateDiff !== 0) return dateDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return combined.slice(0, limit);
}
