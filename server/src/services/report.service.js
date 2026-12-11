import { Expense } from '../models/Expense.js';
import { Purchase } from '../models/Purchase.js';
import { Sale } from '../models/Sale.js';
import { Withdrawal } from '../models/Withdrawal.js';
import { BUSINESS_TIMEZONE } from '../utils/date.js';
import {
  addSanitizedRow,
  addStyledTotalRow,
  createWorkbook,
  formatAppliedFiltersLabel,
  formatDateRangeLabel,
  setupReportSheet,
  workbookToBuffer,
} from '../utils/excel.js';
import {
  calculateEstimatedSurplus,
  decimal128ToNumber,
  toMoneyNumber,
} from '../utils/financial.js';
import { buildDateRangeFilter } from '../utils/queryBuilder.js';
import { buildExpenseFilter, getExpenseSummary } from './expense.service.js';
import {
  getKarigarIncome,
  getKarigarLedger,
  listWithdrawals,
} from './karigar.service.js';
import { buildPurchaseFilter, getPurchaseSummary } from './purchase.service.js';
import { buildSaleFilter, getSaleSummary } from './sale.service.js';
import { getDashboardSummary, getDashboardTrends } from './dashboard.service.js';

const REPORT_TITLES = {
  purchase: 'Purchase Report',
  expense: 'Expense Report',
  sales: 'Sales Report',
  karigar_income: 'Karigar Income Report',
  karigar_upad: 'Karigar Upad Report',
  karigar_ledger: 'Complete Karigar Ledger',
  monthly_business: 'Monthly Business Report',
  yearly_business: 'Yearly Business Report',
  custom_range: 'Custom Date Range Business Report',
  overall_business: 'Overall Business Summary Workbook',
};

const PURCHASE_COLUMNS = [
  { header: 'Date', key: 'date', width: 14, type: 'date' },
  { header: 'Party Name', key: 'partyName', width: 28, type: 'text' },
  { header: 'Item Name', key: 'itemName', width: 24, type: 'text' },
  { header: 'Remarks', key: 'remarksSummary', width: 28, type: 'text' },
  { header: 'Weight (kg)', key: 'weight', width: 15, type: 'weight' },
  { header: 'Rate (INR)', key: 'rate', width: 15, type: 'currency' },
  { header: 'Total (INR)', key: 'total', width: 18, type: 'currency' },
];

const EXPENSE_COLUMNS = [
  { header: 'Date', key: 'date', width: 14, type: 'date' },
  { header: 'Expense Name', key: 'expenseName', width: 34, type: 'text' },
  { header: 'Amount (INR)', key: 'amount', width: 18, type: 'currency' },
];

const SALE_COLUMNS = [
  { header: 'Date', key: 'date', width: 14, type: 'date' },
  { header: 'Party Name', key: 'partyName', width: 26, type: 'text' },
  { header: 'Item Name', key: 'itemName', width: 24, type: 'text' },
  { header: 'Remarks', key: 'remarksSummary', width: 28, type: 'text' },
  { header: 'Weight (kg)', key: 'weight', width: 14, type: 'weight' },
  { header: 'Selling Rate (INR)', key: 'rate', width: 16, type: 'currency' },
  { header: 'Sales Total (INR)', key: 'total', width: 18, type: 'currency' },
  { header: 'Labour Rate (INR)', key: 'labourRate', width: 16, type: 'currency' },
  { header: 'Labour Amount (INR)', key: 'labourAmount', width: 18, type: 'currency' },
];

const KARIGAR_INCOME_COLUMNS = [
  { header: 'Date', key: 'date', width: 14, type: 'date' },
  { header: 'Party Name', key: 'partyName', width: 26, type: 'text' },
  { header: 'Item Name', key: 'itemName', width: 24, type: 'text' },
  { header: 'Weight (kg)', key: 'weight', width: 15, type: 'weight' },
  { header: 'Labour Rate (INR)', key: 'labourRate', width: 18, type: 'currency' },
  { header: 'Labour Amount (INR)', key: 'labourAmount', width: 20, type: 'currency' },
];

const KARIGAR_UPAD_COLUMNS = [
  { header: 'Date', key: 'date', width: 14, type: 'date' },
  { header: 'Upad Amount (INR)', key: 'amount', width: 22, type: 'currency' },
];

const KARIGAR_LEDGER_COLUMNS = [
  { header: 'Date', key: 'date', width: 14, type: 'date' },
  { header: 'Type', key: 'transactionType', width: 14, type: 'text' },
  { header: 'Description', key: 'description', width: 42, type: 'text' },
  { header: 'Income (INR)', key: 'income', width: 16, type: 'currency' },
  { header: 'Upad (INR)', key: 'upad', width: 16, type: 'currency' },
  { header: 'Running Balance (INR)', key: 'runningBalance', width: 22, type: 'currency' },
];

const PERIOD_TREND_COLUMNS = [
  { header: 'Period', key: 'label', width: 18, type: 'text' },
  { header: 'Purchases (INR)', key: 'purchases', width: 18, type: 'currency' },
  { header: 'Sales (INR)', key: 'sales', width: 18, type: 'currency' },
  { header: 'Expenses (INR)', key: 'expenses', width: 18, type: 'currency' },
  { header: 'Labour Cost (INR)', key: 'labourCost', width: 18, type: 'currency' },
  { header: 'Estimated Surplus (INR)', key: 'estimatedSurplus', width: 22, type: 'currency' },
];

async function getYearlyTrends(query = {}) {
  const dateFilter =
    buildDateRangeFilter({
      datePreset: query.datePreset || 'all_time',
      startDate: query.startDate,
      endDate: query.endDate,
    }) || {};
  const matchStage = Object.keys(dateFilter).length ? [{ $match: dateFilter }] : [];

  const yearExpr = {
    $dateToString: {
      format: '%Y',
      date: '$date',
      timezone: BUSINESS_TIMEZONE,
    },
  };

  const [pAgg, sAgg, eAgg] = await Promise.all([
    Purchase.aggregate([
      ...matchStage,
      { $group: { _id: yearExpr, purchases: { $sum: '$total' } } },
    ]),
    Sale.aggregate([
      ...matchStage,
      {
        $group: {
          _id: yearExpr,
          sales: { $sum: '$total' },
          labourCost: { $sum: '$labourAmount' },
        },
      },
    ]),
    Expense.aggregate([
      ...matchStage,
      { $group: { _id: yearExpr, expenses: { $sum: '$amount' } } },
    ]),
  ]);

  const map = new Map();
  const ensure = (yr) => {
    if (!map.has(yr)) {
      map.set(yr, {
        year: yr,
        label: yr,
        purchases: 0,
        sales: 0,
        expenses: 0,
        labourCost: 0,
        estimatedSurplus: 0,
      });
    }
    return map.get(yr);
  };

  for (const r of pAgg) ensure(r._id).purchases = toMoneyNumber(r.purchases);
  for (const r of sAgg) {
    const b = ensure(r._id);
    b.sales = toMoneyNumber(r.sales);
    b.labourCost = toMoneyNumber(r.labourCost);
  }
  for (const r of eAgg) ensure(r._id).expenses = toMoneyNumber(r.expenses);

  return Array.from(map.values())
    .sort((a, b) => a.year.localeCompare(b.year))
    .map((b) => ({
      ...b,
      estimatedSurplus: calculateEstimatedSurplus({
        totalSales: b.sales,
        totalPurchase: b.purchases,
        totalExpense: b.expenses,
        totalLabourCost: b.labourCost,
      }),
    }));
}

function sumTrendRows(rows) {
  let purchases = 0;
  let sales = 0;
  let expenses = 0;
  let labourCost = 0;
  for (const r of rows) {
    purchases += r.purchases;
    sales += r.sales;
    expenses += r.expenses;
    labourCost += r.labourCost;
  }
  return {
    purchases: toMoneyNumber(purchases),
    sales: toMoneyNumber(sales),
    expenses: toMoneyNumber(expenses),
    labourCost: toMoneyNumber(labourCost),
    estimatedSurplus: calculateEstimatedSurplus({
      totalSales: sales,
      totalPurchase: purchases,
      totalExpense: expenses,
      totalLabourCost: labourCost,
    }),
  };
}

function formatItemRemarks(record) {
  if (!Array.isArray(record?.items) || record.items.length === 0) return '';
  const withRemarks = record.items
    .map((it) => ({
      name: String(it.itemName || '').trim(),
      remark: String(it.remark || '').trim(),
    }))
    .filter((it) => it.remark.length > 0);
  if (withRemarks.length === 0) return '';
  if (record.items.length === 1) return withRemarks[0].remark;
  return withRemarks.map((it) => `${it.name}: ${it.remark}`).join('; ');
}

function toReportRecordWithRemarks(doc) {
  const json = doc.toJSON();
  return {
    ...json,
    remarksSummary: formatItemRemarks(json),
  };
}

// --- Shared Worksheet Builders ---

export async function appendPurchaseSheet(workbook, query, sheetName = 'Purchases') {
  const filter = buildPurchaseFilter(query);
  const [docs, summary] = await Promise.all([
    Purchase.find(filter).sort({ date: -1, createdAt: -1 }),
    getPurchaseSummary(query),
  ]);

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Purchase Report',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: PURCHASE_COLUMNS,
  });

  for (const doc of docs) {
    addSanitizedRow(sheet, PURCHASE_COLUMNS, toReportRecordWithRemarks(doc));
  }

  addStyledTotalRow(sheet, PURCHASE_COLUMNS, {
    date: '',
    partyName: `TOTAL (${summary.count} entries)`,
    itemName: '',
    remarksSummary: '',
    weight: summary.totalWeight,
    rate: '',
    total: summary.totalAmount,
  });

  return { sheet, summary, count: docs.length };
}

export async function appendExpenseSheet(workbook, query, sheetName = 'Expenses') {
  const filter = buildExpenseFilter(query);
  const [docs, summary] = await Promise.all([
    Expense.find(filter).sort({ date: -1, createdAt: -1 }),
    getExpenseSummary(query),
  ]);

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Expense Report',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: EXPENSE_COLUMNS,
  });

  for (const doc of docs) {
    addSanitizedRow(sheet, EXPENSE_COLUMNS, doc.toJSON());
  }

  addStyledTotalRow(sheet, EXPENSE_COLUMNS, {
    date: '',
    expenseName: `TOTAL (${summary.count} entries)`,
    amount: summary.totalAmount,
  });

  return { sheet, summary, count: docs.length };
}

export async function appendSaleSheet(workbook, query, sheetName = 'Sales') {
  const filter = buildSaleFilter(query);
  const [docs, summary] = await Promise.all([
    Sale.find(filter).sort({ date: -1, createdAt: -1 }),
    getSaleSummary(query),
  ]);

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Sales Report',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: SALE_COLUMNS,
  });

  for (const doc of docs) {
    addSanitizedRow(sheet, SALE_COLUMNS, toReportRecordWithRemarks(doc));
  }

  addStyledTotalRow(sheet, SALE_COLUMNS, {
    date: '',
    partyName: `TOTAL (${summary.count} entries)`,
    itemName: '',
    remarksSummary: '',
    weight: summary.totalWeight,
    rate: '',
    total: summary.totalSalesAmount,
    labourRate: '',
    labourAmount: summary.totalLabourAmount,
  });

  return { sheet, summary, count: docs.length };
}

export async function appendKarigarIncomeSheet(
  workbook,
  query,
  sheetName = 'Karigar Income'
) {
  const { records, summary } = await getKarigarIncome({
    ...query,
    page: 1,
    limit: 50000,
  });

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Karigar Income Report (Derived from Sales)',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: KARIGAR_INCOME_COLUMNS,
  });

  for (const row of records) {
    addSanitizedRow(sheet, KARIGAR_INCOME_COLUMNS, row);
  }

  addStyledTotalRow(sheet, KARIGAR_INCOME_COLUMNS, {
    date: '',
    partyName: `TOTAL (${summary.count} sales)`,
    itemName: '',
    weight: summary.totalProductionWeight,
    labourRate: '',
    labourAmount: summary.totalLabourIncome,
  });

  return { sheet, summary, count: records.length };
}

export async function appendKarigarUpadSheet(
  workbook,
  query,
  sheetName = 'Karigar Upad'
) {
  const dateFilter = buildDateRangeFilter({
    datePreset: query.datePreset,
    startDate: query.startDate,
    endDate: query.endDate,
  });
  const docs = await Withdrawal.find(dateFilter || {}).sort({
    date: -1,
    createdAt: -1,
  });
  const { summary } = await listWithdrawals({ ...query, page: 1, limit: 1 });

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Karigar Upad (Withdrawals) Report',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: KARIGAR_UPAD_COLUMNS,
  });

  for (const doc of docs) {
    addSanitizedRow(sheet, KARIGAR_UPAD_COLUMNS, doc.toJSON());
  }

  addStyledTotalRow(sheet, KARIGAR_UPAD_COLUMNS, {
    date: `TOTAL (${summary.count})`,
    amount: summary.totalUpad,
  });

  return { sheet, summary, count: docs.length };
}

export async function appendKarigarLedgerSheet(
  workbook,
  query,
  sheetName = 'Karigar Ledger'
) {
  const { allFilteredRecords, period } = await getKarigarLedger({
    ...query,
    sortOrder: 'asc',
    page: 1,
    limit: 50000,
  });

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Complete Karigar Ledger',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: KARIGAR_LEDGER_COLUMNS,
  });

  if (period.hasDateFilter) {
    addSanitizedRow(sheet, KARIGAR_LEDGER_COLUMNS, {
      date: '',
      transactionType: 'OPENING',
      description: 'Opening Balance before selected period',
      income: '',
      upad: '',
      runningBalance: period.openingBalance,
    });
  }

  for (const row of allFilteredRecords) {
    addSanitizedRow(sheet, KARIGAR_LEDGER_COLUMNS, {
      ...row,
      transactionType: row.transactionType === 'income' ? 'Income' : 'Upad',
      income: row.income || 0,
      upad: row.upad || 0,
    });
  }

  addStyledTotalRow(sheet, KARIGAR_LEDGER_COLUMNS, {
    date: '',
    transactionType: 'CLOSING',
    description: 'Period Totals & Closing Balance',
    income: period.income,
    upad: period.upad,
    runningBalance: period.closingBalance,
  });

  return { sheet, period, count: allFilteredRecords.length };
}

async function appendBusinessSummarySheet(workbook, query, sheetName = 'Summary') {
  const { period, overallKarigar } = await getDashboardSummary(query);

  const SUMMARY_COLS = [
    { header: 'Metric', key: 'metric', width: 38, type: 'text' },
    { header: 'Value', key: 'value', width: 22, type: 'currency' },
    { header: 'Notes', key: 'notes', width: 42, type: 'text' },
  ];

  const sheet = setupReportSheet(workbook, {
    sheetName,
    title: 'Overall Business Summary',
    dateRangeLabel: formatDateRangeLabel(query),
    filtersLabel: formatAppliedFiltersLabel(query),
    columns: SUMMARY_COLS,
  });

  const rows = [
    {
      metric: 'Total Sales Amount',
      value: period.totalSalesAmount,
      notes: `${period.salesCount} transactions (${decimal128ToNumber(period.totalSoldWeight)} kg)`,
    },
    {
      metric: 'Total Purchase Amount',
      value: period.totalPurchaseAmount,
      notes: `${period.purchaseCount} transactions (${decimal128ToNumber(period.totalPurchaseWeight)} kg)`,
    },
    {
      metric: 'Total Expense Amount',
      value: period.totalExpenseAmount,
      notes: `${period.expenseCount} entries`,
    },
    {
      metric: 'Total Labour Cost (from Sales)',
      value: period.totalLabourCost,
      notes: 'Derived from Sales records',
    },
    {
      metric: 'Estimated Business Surplus',
      value: period.estimatedBusinessSurplus,
      notes: 'Sales - Purchase - Expense - Labour Cost (Not accounting profit)',
    },
    {
      metric: 'Period Karigar Upad (Withdrawals)',
      value: period.totalKarigarUpad,
      notes: `${period.withdrawalCount} withdrawals (not subtracted from surplus)`,
    },
    {
      metric: 'All-Time Karigar Labour Income',
      value: overallKarigar.totalLabourIncome,
      notes: 'Cumulative all-time earnings',
    },
    {
      metric: 'All-Time Karigar Upad',
      value: overallKarigar.totalUpad,
      notes: 'Cumulative all-time withdrawals',
    },
    {
      metric:
        overallKarigar.pendingBalance < 0
          ? 'All-Time Karigar Advance Paid'
          : 'All-Time Karigar Pending Balance',
      value:
        overallKarigar.pendingBalance < 0
          ? overallKarigar.advancePaid
          : overallKarigar.pendingBalance,
      notes: 'Total Labour Income - Total Upad',
    },
  ];

  for (const r of rows) {
    addSanitizedRow(sheet, SUMMARY_COLS, r);
  }

  return { period, overallKarigar };
}

// --- Public Preview & Export Services ---

export async function getReportPreview(query = {}) {
  const reportType = query.reportType || 'overall_business';
  const title = REPORT_TITLES[reportType] || 'Business Report';
  const dateRangeLabel = formatDateRangeLabel(query);
  const appliedFilters = formatAppliedFiltersLabel(query);

  if (reportType === 'purchase') {
    const filter = buildPurchaseFilter(query);
    const [docs, summary] = await Promise.all([
      Purchase.find(filter).sort({ date: -1, createdAt: -1 }).limit(500),
      getPurchaseSummary(query),
    ]);
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary,
      columns: PURCHASE_COLUMNS,
      rows: docs.map(toReportRecordWithRemarks),
      totalRows: summary.count,
    };
  }

  if (reportType === 'expense') {
    const filter = buildExpenseFilter(query);
    const [docs, summary] = await Promise.all([
      Expense.find(filter).sort({ date: -1, createdAt: -1 }).limit(500),
      getExpenseSummary(query),
    ]);
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary,
      columns: EXPENSE_COLUMNS,
      rows: docs.map((d) => d.toJSON()),
      totalRows: summary.count,
    };
  }

  if (reportType === 'sales') {
    const filter = buildSaleFilter(query);
    const [docs, summary] = await Promise.all([
      Sale.find(filter).sort({ date: -1, createdAt: -1 }).limit(500),
      getSaleSummary(query),
    ]);
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary,
      columns: SALE_COLUMNS,
      rows: docs.map(toReportRecordWithRemarks),
      totalRows: summary.count,
    };
  }

  if (reportType === 'karigar_income') {
    const { records, summary } = await getKarigarIncome({
      ...query,
      page: 1,
      limit: 500,
    });
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary,
      columns: KARIGAR_INCOME_COLUMNS,
      rows: records,
      totalRows: summary.count,
    };
  }

  if (reportType === 'karigar_upad') {
    const { records, summary } = await listWithdrawals({
      ...query,
      page: 1,
      limit: 500,
    });
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary,
      columns: KARIGAR_UPAD_COLUMNS,
      rows: records,
      totalRows: summary.count,
    };
  }

  if (reportType === 'karigar_ledger') {
    const { allFilteredRecords, overall, period } = await getKarigarLedger({
      ...query,
      sortOrder: 'asc',
      page: 1,
      limit: 500,
    });
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary: { overall, period },
      columns: KARIGAR_LEDGER_COLUMNS,
      rows: allFilteredRecords.slice(0, 500),
      totalRows: allFilteredRecords.length,
    };
  }

  if (reportType === 'monthly_business' || reportType === 'yearly_business') {
    const rows =
      reportType === 'monthly_business'
        ? await getDashboardTrends(query)
        : await getYearlyTrends(query);
    const totals = sumTrendRows(rows);
    return {
      reportType,
      title,
      dateRangeLabel,
      appliedFilters,
      summary: totals,
      columns: PERIOD_TREND_COLUMNS,
      rows,
      totalRows: rows.length,
    };
  }

  // custom_range or overall_business
  const summary = await getDashboardSummary(query);
  const { period, overallKarigar } = summary;
  const rows = [
    {
      metric: 'Total Sales Amount',
      value: period.totalSalesAmount,
      notes: `${period.salesCount} sales (${period.totalSoldWeight} kg)`,
    },
    {
      metric: 'Total Purchase Amount',
      value: period.totalPurchaseAmount,
      notes: `${period.purchaseCount} purchases (${period.totalPurchaseWeight} kg)`,
    },
    {
      metric: 'Total Expense Amount',
      value: period.totalExpenseAmount,
      notes: `${period.expenseCount} expenses`,
    },
    {
      metric: 'Total Labour Cost',
      value: period.totalLabourCost,
      notes: 'Derived from Sales',
    },
    {
      metric: 'Estimated Business Surplus',
      value: period.estimatedBusinessSurplus,
      notes: 'Sales − Purchase − Expense − Labour Cost',
    },
    {
      metric: 'Period Karigar Upad',
      value: period.totalKarigarUpad,
      notes: `${period.withdrawalCount} withdrawals`,
    },
    {
      metric: 'All-Time Karigar Pending Balance',
      value: overallKarigar.pendingBalance,
      notes: 'Total Labour Income − Total Upad',
    },
  ];

  return {
    reportType,
    title,
    dateRangeLabel,
    appliedFilters,
    summary,
    columns: [
      { header: 'Metric', key: 'metric', type: 'text' },
      { header: 'Amount (INR)', key: 'value', type: 'currency' },
      { header: 'Details', key: 'notes', type: 'text' },
    ],
    rows,
    totalRows: rows.length,
  };
}

export async function exportReportExcel(query = {}) {
  const reportType = query.reportType || 'overall_business';
  const workbook = createWorkbook();

  if (reportType === 'purchase') {
    await appendPurchaseSheet(workbook, query, 'Purchases');
  } else if (reportType === 'expense') {
    await appendExpenseSheet(workbook, query, 'Expenses');
  } else if (reportType === 'sales') {
    await appendSaleSheet(workbook, query, 'Sales');
  } else if (reportType === 'karigar_income') {
    await appendKarigarIncomeSheet(workbook, query, 'Karigar Income');
  } else if (reportType === 'karigar_upad') {
    await appendKarigarUpadSheet(workbook, query, 'Karigar Upad');
  } else if (reportType === 'karigar_ledger') {
    await appendKarigarLedgerSheet(workbook, query, 'Karigar Ledger');
  } else if (
    reportType === 'monthly_business' ||
    reportType === 'yearly_business'
  ) {
    const rows =
      reportType === 'monthly_business'
        ? await getDashboardTrends(query)
        : await getYearlyTrends(query);
    const totals = sumTrendRows(rows);
    const sheet = setupReportSheet(workbook, {
      sheetName:
        reportType === 'monthly_business'
          ? 'Monthly Business'
          : 'Yearly Business',
      title: REPORT_TITLES[reportType],
      dateRangeLabel: formatDateRangeLabel(query),
      filtersLabel: formatAppliedFiltersLabel(query),
      columns: PERIOD_TREND_COLUMNS,
    });
    for (const r of rows) {
      addSanitizedRow(sheet, PERIOD_TREND_COLUMNS, r);
    }
    addStyledTotalRow(sheet, PERIOD_TREND_COLUMNS, {
      label: 'TOTAL',
      ...totals,
    });
  } else if (reportType === 'custom_range') {
    await appendBusinessSummarySheet(workbook, query, 'Summary');
    await appendPurchaseSheet(workbook, query, 'Purchases');
    await appendExpenseSheet(workbook, query, 'Expenses');
    await appendSaleSheet(workbook, query, 'Sales');
  } else {
    // Overall Business Workbook: 7 separate worksheets
    await appendBusinessSummarySheet(workbook, query, 'Summary');
    await appendPurchaseSheet(workbook, query, 'Purchases');
    await appendExpenseSheet(workbook, query, 'Expenses');
    await appendSaleSheet(workbook, query, 'Sales');
    await appendKarigarIncomeSheet(workbook, query, 'Karigar Income');
    await appendKarigarUpadSheet(workbook, query, 'Karigar Upad');
    await appendKarigarLedgerSheet(workbook, query, 'Karigar Ledger');
  }

  return workbookToBuffer(workbook);
}
