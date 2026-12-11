import { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import {
  AmountDisplay,
  DataTable,
  DateRangeFilter,
  ExportButton,
  PageHeader,
  SearchInput,
  StatCard,
  WeightDisplay,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { exportReportExcel } from '@/services/reportService';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY } from '@/utils/format';
import { useReportPreviewQuery } from '@/features/reports/useReports';
import { usePurchaseSuggestionsQuery } from '@/features/purchases/usePurchases';
import { useSaleSuggestionsQuery } from '@/features/sales/useSales';
import { useExpenseSuggestionsQuery } from '@/features/expenses/useExpenses';

const REPORT_TYPE_OPTIONS = [
  { value: 'overall_business', label: 'Overall Business Summary (7-Sheet Workbook)' },
  { value: 'purchase', label: 'Purchase Report' },
  { value: 'expense', label: 'Expense Report' },
  { value: 'sales', label: 'Sales Report' },
  { value: 'karigar_income', label: 'Labour Income Report' },
  { value: 'karigar_upad', label: 'Labour Upad Report' },
  { value: 'karigar_ledger', label: 'Complete Labour Ledger' },
  { value: 'monthly_business', label: 'Monthly Business Report' },
  { value: 'yearly_business', label: 'Yearly Business Report' },
  { value: 'custom_range', label: 'Custom Date Range Report' },
];

export default function ReportsPage() {
  const { toast } = useToast();
  const [reportType, setReportType] = useState('overall_business');
  const [datePreset, setDatePreset] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [partyName, setPartyName] = useState('');
  const [itemName, setItemName] = useState('');
  const [expenseName, setExpenseName] = useState('');
  const [transactionType, setTransactionType] = useState('all');
  const [isExporting, setIsExporting] = useState(false);

  const supportsPartyItem = ['purchase', 'sales', 'karigar_income'].includes(
    reportType
  );
  const supportsExpenseFilter = reportType === 'expense';
  const supportsSearch = [
    'purchase',
    'expense',
    'sales',
    'karigar_income',
    'karigar_ledger',
  ].includes(reportType);
  const supportsTxType = reportType === 'karigar_ledger';

  const queryParams = useMemo(() => {
    const params = {
      reportType,
      datePreset: reportType === 'custom_range' ? 'custom' : datePreset,
    };
    if (params.datePreset === 'custom') {
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
    }
    if (supportsSearch && search.trim()) params.search = search.trim();
    if (supportsPartyItem) {
      if (partyName) params.partyName = partyName;
      if (itemName) params.itemName = itemName;
    }
    if (supportsExpenseFilter && expenseName) params.expenseName = expenseName;
    if (supportsTxType) params.transactionType = transactionType;
    return params;
  }, [
    reportType,
    datePreset,
    startDate,
    endDate,
    search,
    partyName,
    itemName,
    expenseName,
    transactionType,
    supportsSearch,
    supportsPartyItem,
    supportsExpenseFilter,
    supportsTxType,
  ]);

  const previewQuery = useReportPreviewQuery(queryParams);
  const purchaseSug = usePurchaseSuggestionsQuery();
  const saleSug = useSaleSuggestionsQuery();
  const expenseSug = useExpenseSuggestionsQuery();

  const partyOptions = useMemo(() => {
    if (reportType === 'purchase') return purchaseSug.data?.data?.partyNames || [];
    return saleSug.data?.data?.partyNames || [];
  }, [reportType, purchaseSug.data, saleSug.data]);

  const itemOptions = useMemo(() => {
    if (reportType === 'purchase') return purchaseSug.data?.data?.itemNames || [];
    return saleSug.data?.data?.itemNames || [];
  }, [reportType, purchaseSug.data, saleSug.data]);

  const expenseOptions = expenseSug.data?.data?.expenseNames || [];

  const preview = previewQuery.data?.data;

  const tableColumns = useMemo(() => {
    if (!preview?.columns) return [];
    return preview.columns.map((col) => ({
      key: col.key,
      header: col.header,
      align:
        col.type === 'currency' || col.type === 'weight' || col.type === 'number'
          ? 'right'
          : 'left',
      render: (row) => {
        const val = row[col.key];
        if (col.type === 'date') {
          return (
            <span className="tabular-nums whitespace-nowrap">
              {formatDateDDMMYYYY(val)}
            </span>
          );
        }
        if (col.type === 'currency') {
          return <AmountDisplay value={val} />;
        }
        if (col.type === 'weight') {
          return <WeightDisplay value={val} />;
        }
        return val ?? '—';
      },
    }));
  }, [preview?.columns]);

  const handleReportTypeChange = (nextType) => {
    setReportType(nextType);
    setPartyName('');
    setItemName('');
    setExpenseName('');
    setTransactionType('all');
    if (nextType === 'custom_range') {
      setDatePreset('custom');
    } else if (nextType === 'yearly_business' && datePreset === 'this_month') {
      setDatePreset('all_time');
    }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportReportExcel(queryParams);
      toast.success('Excel report downloaded');
    } catch (err) {
      toast.error('Export failed', getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const renderSummaryCards = () => {
    if (!preview?.summary) return null;
    const s = preview.summary;

    if (reportType === 'purchase') {
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Purchase"
            value={<AmountDisplay value={s.totalAmount} />}
          />
          <StatCard
            title="Total Weight"
            value={<WeightDisplay value={s.totalWeight} />}
          />
          <StatCard title="Entries" value={<span className="tabular-nums">{s.count}</span>} />
        </div>
      );
    }

    if (reportType === 'expense') {
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            title="Total Expenses"
            value={<AmountDisplay value={s.totalAmount} />}
          />
          <StatCard title="Entries" value={<span className="tabular-nums">{s.count}</span>} />
        </div>
      );
    }

    if (reportType === 'sales') {
      return (
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard
            title="Total Sales"
            value={<AmountDisplay value={s.totalSalesAmount} tone="positive" />}
          />
          <StatCard
            title="Sold Weight"
            value={<WeightDisplay value={s.totalWeight} />}
          />
          <StatCard
            title="Total Labour"
            value={<AmountDisplay value={s.totalLabourAmount} tone="warning" />}
          />
          <StatCard title="Entries" value={<span className="tabular-nums">{s.count}</span>} />
        </div>
      );
    }

    if (reportType === 'karigar_income') {
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Labour Income"
            value={<AmountDisplay value={s.totalLabourIncome} tone="positive" />}
          />
          <StatCard
            title="Production Weight"
            value={<WeightDisplay value={s.totalProductionWeight} />}
          />
          <StatCard title="Sales Entries" value={<span className="tabular-nums">{s.count}</span>} />
        </div>
      );
    }

    if (reportType === 'karigar_upad') {
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            title="Total Upad"
            value={<AmountDisplay value={s.totalUpad} tone="warning" />}
          />
          <StatCard title="Withdrawals" value={<span className="tabular-nums">{s.count}</span>} />
        </div>
      );
    }

    if (reportType === 'karigar_ledger') {
      return (
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard
            title="Opening Balance"
            value={<AmountDisplay value={s.period?.openingBalance} tone="auto" />}
          />
          <StatCard
            title="Period Income"
            value={<AmountDisplay value={s.period?.income} tone="positive" />}
          />
          <StatCard
            title="Period Upad"
            value={<AmountDisplay value={s.period?.upad} tone="warning" />}
          />
          <StatCard
            title="Closing Balance"
            value={<AmountDisplay value={s.period?.closingBalance} tone="auto" />}
          />
        </div>
      );
    }

    if (reportType === 'monthly_business' || reportType === 'yearly_business') {
      return (
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard
            title="Total Sales"
            value={<AmountDisplay value={s.sales} tone="positive" />}
          />
          <StatCard
            title="Total Purchases"
            value={<AmountDisplay value={s.purchases} />}
          />
          <StatCard
            title="Expenses + Labour"
            value={<AmountDisplay value={(s.expenses || 0) + (s.labourCost || 0)} />}
          />
          <StatCard
            title="Estimated Surplus"
            value={<AmountDisplay value={s.estimatedSurplus} tone="auto" />}
          />
        </div>
      );
    }

    // overall_business / custom_range
    const p = s.period || {};
    return (
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard
          title="Total Sales"
          value={<AmountDisplay value={p.totalSalesAmount} tone="positive" />}
        />
        <StatCard
          title="Total Purchases"
          value={<AmountDisplay value={p.totalPurchaseAmount} />}
        />
        <StatCard
          title="Expenses + Labour"
          value={
            <AmountDisplay
              value={(p.totalExpenseAmount || 0) + (p.totalLabourCost || 0)}
            />
          }
        />
        <StatCard
          title="Estimated Surplus"
          value={<AmountDisplay value={p.estimatedBusinessSurplus} tone="auto" />}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Reports & Excel Export"
          description="Generate filtered business reports, preview printable summaries, and export formatted Excel workbooks."
          breadcrumbs={[
            { label: 'Dashboard', to: '/' },
            { label: 'Reports' },
          ]}
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                disabled={!preview?.rows?.length}
              >
                <Printer className="h-4 w-4" />
                <span>Print Report</span>
              </Button>
              <ExportButton
                onClick={handleExport}
                isExporting={isExporting}
                label={
                  reportType === 'overall_business'
                    ? 'Export 7-Sheet Workbook'
                    : 'Download Excel'
                }
              />
            </>
          }
        />
      </div>

      {/* Report Configuration Controls (hidden when printing) */}
      <Card className="shadow-sm print:hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Report Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={reportType}
              onChange={(e) => handleReportTypeChange(e.target.value)}
              aria-label="Report type"
              className="w-full sm:w-80"
            >
              {REPORT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <DateRangeFilter
              datePreset={reportType === 'custom_range' ? 'custom' : datePreset}
              startDate={startDate}
              endDate={endDate}
              onPresetChange={(val) => {
                setDatePreset(val);
                if (val !== 'custom') {
                  setStartDate('');
                  setEndDate('');
                }
              }}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
          </div>

          {(supportsSearch ||
            supportsPartyItem ||
            supportsExpenseFilter ||
            supportsTxType) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {supportsSearch && (
                <SearchInput
                  value={search}
                  onChange={setSearch}
                />
              )}
              {supportsPartyItem && (
                <>
                  <Select
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    aria-label="Filter by party"
                    className="w-full sm:w-44"
                  >
                    <option value="">All Parties</option>
                    {partyOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    aria-label="Filter by item"
                    className="w-full sm:w-44"
                  >
                    <option value="">All Items</option>
                    {itemOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </>
              )}
              {supportsExpenseFilter && (
                <Select
                  value={expenseName}
                  onChange={(e) => setExpenseName(e.target.value)}
                  aria-label="Filter by expense name"
                  className="w-full sm:w-48"
                >
                  <option value="">All Expense Names</option>
                  {expenseOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
              {supportsTxType && (
                <Select
                  value={transactionType}
                  onChange={(e) => setTransactionType(e.target.value)}
                  aria-label="Filter by transaction type"
                  className="w-full sm:w-44"
                >
                  <option value="all">All Transactions</option>
                  <option value="income">Income Only</option>
                  <option value="upad">Upad Only</option>
                </Select>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Printable Report Header */}
      {preview && (
        <div className="rounded-lg border bg-white p-4 text-sm">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {preview.title}
              </h2>
              <p className="text-xs text-muted-foreground">
                Period: {preview.dateRangeLabel} · Filters: {preview.appliedFilters}
              </p>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {preview.totalRows} total records
            </p>
          </div>
        </div>
      )}

      {renderSummaryCards()}

      <DataTable
        columns={tableColumns}
        data={preview?.rows || []}
        isLoading={previewQuery.isLoading}
        isError={previewQuery.isError}
        errorMessage={getErrorMessage(
          previewQuery.error,
          'Failed to generate report preview.'
        )}
        onRetry={previewQuery.refetch}
        emptyTitle="No records for this report"
        emptyDescription="Try selecting a different date range or clearing filters."
        emptyAction={
          <FileSpreadsheet className="h-5 w-5 text-slate-400" />
        }
      />
    </div>
  );
}
