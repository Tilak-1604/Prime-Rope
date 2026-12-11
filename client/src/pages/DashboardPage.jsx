import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Hammer,
  IndianRupee,
  Info,
  Plus,
  Receipt,
  Scale,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AmountDisplay,
  DateRangeFilter,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  WeightDisplay,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY, formatINR, formatWeight } from '@/utils/format';
import {
  useDashboardExpenseBreakdownQuery,
  useDashboardRecentTransactionsQuery,
  useDashboardSummaryQuery,
  useDashboardTrendsQuery,
} from '@/features/dashboard/useDashboard';
import { DashboardCharts } from '@/features/dashboard/DashboardCharts';
import { PurchaseFormDialog } from '@/features/purchases/PurchaseFormDialog';
import {
  useCreatePurchaseMutation,
  usePurchaseSuggestionsQuery,
} from '@/features/purchases/usePurchases';
import { ExpenseFormDialog } from '@/features/expenses/ExpenseFormDialog';
import {
  useCreateExpenseMutation,
  useExpenseSuggestionsQuery,
} from '@/features/expenses/useExpenses';
import { SaleFormDialog } from '@/features/sales/SaleFormDialog';
import {
  useCreateSaleMutation,
  useSaleSuggestionsQuery,
} from '@/features/sales/useSales';
import { WithdrawalFormDialog } from '@/features/karigar/WithdrawalFormDialog';
import { useCreateWithdrawalMutation } from '@/features/karigar/useKarigar';

const MODULE_BADGES = {
  sale: { label: 'Sale', variant: 'success' },
  purchase: { label: 'Purchase', variant: 'default' },
  expense: { label: 'Expense', variant: 'warning' },
  upad: { label: 'Upad', variant: 'secondary' },
};

export default function DashboardPage() {
  const { toast } = useToast();
  const [datePreset, setDatePreset] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Quick Action Dialog State
  const [activeDialog, setActiveDialog] = useState(null); // 'purchase' | 'expense' | 'sale' | 'upad' | null

  const queryParams = useMemo(() => {
    const params = { datePreset };
    if (datePreset === 'custom') {
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
    }
    return params;
  }, [datePreset, startDate, endDate]);

  const summaryQuery = useDashboardSummaryQuery(queryParams);
  const trendsQuery = useDashboardTrendsQuery(queryParams);
  const expenseQuery = useDashboardExpenseBreakdownQuery(queryParams);
  const recentQuery = useDashboardRecentTransactionsQuery({
    ...queryParams,
    limit: 10,
  });

  // Suggestions & Mutations for Quick Action Dialogs (fetched lazily when dialog opens)
  const purchaseSuggestions = usePurchaseSuggestionsQuery(
    activeDialog === 'purchase'
  );
  const expenseSuggestions = useExpenseSuggestionsQuery(
    activeDialog === 'expense'
  );
  const saleSuggestions = useSaleSuggestionsQuery(activeDialog === 'sale');

  const createPurchase = useCreatePurchaseMutation();
  const createExpense = useCreateExpenseMutation();
  const createSale = useCreateSaleMutation();
  const createWithdrawal = useCreateWithdrawalMutation();

  const period = summaryQuery.data?.data?.period || {
    totalPurchaseAmount: 0,
    totalPurchaseWeight: 0,
    purchaseCount: 0,
    totalSalesAmount: 0,
    totalSoldWeight: 0,
    salesCount: 0,
    totalExpenseAmount: 0,
    expenseCount: 0,
    totalLabourCost: 0,
    totalKarigarUpad: 0,
    withdrawalCount: 0,
    estimatedBusinessSurplus: 0,
  };

  const overallKarigar = summaryQuery.data?.data?.overallKarigar || {
    totalProductionWeight: 0,
    totalLabourIncome: 0,
    totalUpad: 0,
    pendingBalance: 0,
    advancePaid: 0,
  };

  const handleQuickPurchase = async (values) => {
    try {
      const res = await createPurchase.mutateAsync(values);
      toast.success(
        res?.meta?.duplicateWarning
          ? 'Purchase added (similar entry exists for this date)'
          : 'Purchase added successfully'
      );
      setActiveDialog(null);
    } catch (err) {
      toast.error('Unable to add purchase', getErrorMessage(err));
    }
  };

  const handleQuickExpense = async (values) => {
    try {
      const res = await createExpense.mutateAsync(values);
      toast.success(
        res?.meta?.duplicateWarning
          ? 'Expense added (similar entry exists for this date)'
          : 'Expense added successfully'
      );
      setActiveDialog(null);
    } catch (err) {
      toast.error('Unable to add expense', getErrorMessage(err));
    }
  };

  const handleQuickSale = async (values) => {
    try {
      const res = await createSale.mutateAsync(values);
      toast.success(
        res?.meta?.duplicateWarning
          ? 'Sale added (similar entry exists for this date)'
          : 'Sale added successfully'
      );
      setActiveDialog(null);
    } catch (err) {
      toast.error('Unable to add sale', getErrorMessage(err));
    }
  };

  const handleQuickUpad = async (values) => {
    try {
      const res = await createWithdrawal.mutateAsync(values);
      if (res?.meta?.exceedsPendingBalance) {
        toast.warning(
          'Upad recorded (Advance Paid)',
          `Advance paid: ${formatINR(res.meta.advancePaidAmount)}`
        );
      } else {
        toast.success('Upad withdrawal recorded');
      }
      setActiveDialog(null);
    } catch (err) {
      toast.error('Unable to record Upad', getErrorMessage(err));
    }
  };

  const recentTransactions = recentQuery.data?.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Dashboard"
        description="Live financial overview, trends, labour balance, and quick transaction entry."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Dashboard' }]}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveDialog('purchase')}
            >
              <Plus className="h-4 w-4" />
              <span>Add Purchase</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveDialog('expense')}
            >
              <Plus className="h-4 w-4" />
              <span>Add Expense</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveDialog('upad')}
            >
              <Plus className="h-4 w-4" />
              <span>Add Upad</span>
            </Button>
            <Button size="sm" onClick={() => setActiveDialog('sale')}>
              <Plus className="h-4 w-4" />
              <span>Add Sale</span>
            </Button>
          </>
        }
      />

      {/* Period Filter + All-Time Karigar Balance Strip */}
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Dashboard Period
          </p>
          <DateRangeFilter
            datePreset={datePreset}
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

        <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-2.5 sm:text-right">
          <p className="text-xs font-medium text-slate-600">
            Current All-Time Labour{' '}
            {overallKarigar.pendingBalance < 0
              ? 'Advance Paid'
              : 'Pending Balance'}
          </p>
          <div className="mt-0.5 flex items-center gap-2 sm:justify-end">
            <AmountDisplay
              value={
                overallKarigar.pendingBalance < 0
                  ? overallKarigar.advancePaid
                  : overallKarigar.pendingBalance
              }
              tone={
                overallKarigar.pendingBalance < 0
                  ? 'negative'
                  : overallKarigar.pendingBalance > 0
                  ? 'warning'
                  : 'neutral'
              }
              className="text-lg font-semibold"
            />
            <Link
              to="/labour"
              className="text-xs font-medium text-primary hover:underline"
            >
              View Ledger
            </Link>
          </div>
        </div>
      </div>

      {summaryQuery.isError && (
        <ErrorState
          message={getErrorMessage(
            summaryQuery.error,
            'Failed to load dashboard summary.'
          )}
          onRetry={summaryQuery.refetch}
        />
      )}

      {/* Period Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Sales"
          value={
            <AmountDisplay value={period.totalSalesAmount} tone="positive" />
          }
          subtitle={`${period.salesCount} sales · ${formatWeight(period.totalSoldWeight)}`}
          icon={TrendingUp}
          tone="positive"
          isLoading={summaryQuery.isLoading}
        />
        <StatCard
          title="Total Purchases"
          value={<AmountDisplay value={period.totalPurchaseAmount} />}
          subtitle={`${period.purchaseCount} purchases · ${formatWeight(period.totalPurchaseWeight)}`}
          icon={ShoppingBag}
          isLoading={summaryQuery.isLoading}
        />
        <StatCard
          title="Total Expenses"
          value={<AmountDisplay value={period.totalExpenseAmount} />}
          subtitle={`${period.expenseCount} expense entries`}
          icon={Receipt}
          isLoading={summaryQuery.isLoading}
        />
        <StatCard
          title="Total Labour Cost"
          value={<AmountDisplay value={period.totalLabourCost} tone="warning" />}
          subtitle="Derived from period Sales"
          icon={Hammer}
          tone="warning"
          isLoading={summaryQuery.isLoading}
        />
        <StatCard
          title="Labour Upad (Period)"
          value={<AmountDisplay value={period.totalKarigarUpad} />}
          subtitle={`${period.withdrawalCount} withdrawals (not subtracted from surplus)`}
          icon={Wallet}
          isLoading={summaryQuery.isLoading}
        />
        <StatCard
          title="Estimated Business Surplus"
          value={
            <AmountDisplay
              value={period.estimatedBusinessSurplus}
              tone="auto"
            />
          }
          subtitle="Sales − Purchase − Expense − Labour Cost"
          icon={IndianRupee}
          tone={
            period.estimatedBusinessSurplus < 0
              ? 'danger'
              : period.estimatedBusinessSurplus > 0
              ? 'positive'
              : 'default'
          }
          isLoading={summaryQuery.isLoading}
        />
      </div>

      {/* Explicit Estimated Business Surplus Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-slate-400" />
        <p>
          <span className="font-semibold text-slate-800">
            Estimated Business Surplus
          </span>{' '}
          is calculated as{' '}
          <span className="font-medium">
            Total Sales − Total Purchase − Total Expense − Total Labour Cost
          </span>
          . Labour Upad withdrawals are not subtracted again because labour cost
          is already included. This is an operational estimate and not formal
          accounting profit (inventory and accounting adjustments are outside scope).
        </p>
      </div>

      {/* Karigar Income vs Upad & Weight Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Sold Weight (Period)
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                <WeightDisplay value={period.totalSoldWeight} />
              </p>
            </div>
            <Scale className="h-5 w-5 text-slate-400" />
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Purchase Weight (Period)
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                <WeightDisplay value={period.totalPurchaseWeight} />
              </p>
            </div>
            <Scale className="h-5 w-5 text-slate-400" />
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Period Labour vs Upad
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                <AmountDisplay value={period.totalLabourCost} tone="positive" />{' '}
                <span className="text-slate-400 font-normal">/</span>{' '}
                <AmountDisplay value={period.totalKarigarUpad} tone="warning" />
              </p>
            </div>
            <Hammer className="h-5 w-5 text-slate-400" />
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts */}
      <DashboardCharts
        trends={trendsQuery.data?.data || []}
        trendsLoading={trendsQuery.isLoading}
        expenseBreakdown={expenseQuery.data?.data || { totalAmount: 0, items: [] }}
        expenseLoading={expenseQuery.isLoading}
      />

      {/* Recent Transactions across all 4 modules */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {recentQuery.isLoading ? (
            <LoadingSkeleton rows={5} columns={4} />
          ) : recentQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                recentQuery.error,
                'Failed to load recent transactions.'
              )}
              onRetry={recentQuery.refetch}
            />
          ) : !recentTransactions.length ? (
            <EmptyState
              title="No transactions in this period"
              description="Use the quick action buttons above to record a purchase, expense, sale, or Upad."
              className="py-8"
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => {
                const badge = MODULE_BADGES[tx.module] || MODULE_BADGES.purchase;
                return (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {tx.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatDateDDMMYYYY(tx.date)} · {tx.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <AmountDisplay
                        value={tx.amount}
                        tone={tx.module === 'sale' ? 'positive' : 'neutral'}
                        className="font-semibold"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reusable Quick Action Dialogs */}
      <PurchaseFormDialog
        open={activeDialog === 'purchase'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        suggestions={purchaseSuggestions.data?.data || { partyNames: [], itemNames: [] }}
        onSubmit={handleQuickPurchase}
        isSubmitting={createPurchase.isPending}
      />

      <ExpenseFormDialog
        open={activeDialog === 'expense'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        suggestions={expenseSuggestions.data?.data || { expenseNames: [] }}
        onSubmit={handleQuickExpense}
        isSubmitting={createExpense.isPending}
      />

      <SaleFormDialog
        open={activeDialog === 'sale'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        suggestions={saleSuggestions.data?.data || { partyNames: [], itemNames: [] }}
        onSubmit={handleQuickSale}
        isSubmitting={createSale.isPending}
      />

      <WithdrawalFormDialog
        open={activeDialog === 'upad'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        currentPendingBalance={overallKarigar.pendingBalance}
        onSubmit={handleQuickUpad}
        isSubmitting={createWithdrawal.isPending}
      />
    </div>
  );
}
