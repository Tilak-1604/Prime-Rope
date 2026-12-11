import { useMemo, useState } from 'react';
import {
  BookOpen,
  Hammer,
  IndianRupee,
  Pencil,
  Plus,
  Scale,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import {
  AmountDisplay,
  ConfirmDeleteDialog,
  DataTable,
  ExportButton,
  FilterBar,
  PageHeader,
  Pagination,
  StatCard,
  WeightDisplay,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { exportKarigarExcel } from '@/services/karigarService';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY, formatINR } from '@/utils/format';
import { cn } from '@/lib/utils';
import { WithdrawalFormDialog } from '@/features/karigar/WithdrawalFormDialog';
import {
  useCreateWithdrawalMutation,
  useDeleteWithdrawalMutation,
  useKarigarIncomeQuery,
  useKarigarLedgerQuery,
  useKarigarSummaryQuery,
  useUpdateWithdrawalMutation,
  useWithdrawalsQuery,
} from '@/features/karigar/useKarigar';

const TABS = [
  { id: 'income', label: 'Income History' },
  { id: 'upad', label: 'Upad History' },
  { id: 'ledger', label: 'Complete Ledger' },
];

const INITIAL_FILTERS = {
  search: '',
  datePreset: 'all_time',
  startDate: '',
  endDate: '',
  transactionType: 'all',
  sortBy: 'date',
  sortOrder: 'desc',
  page: 1,
  limit: 20,
};

export default function KarigarPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('income');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [formOpen, setFormOpen] = useState(false);
  const [editingWithdrawal, setEditingWithdrawal] = useState(null);
  const [deletingWithdrawal, setDeletingWithdrawal] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const queryParams = useMemo(() => {
    const params = {
      page: filters.page,
      limit: filters.limit,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      datePreset: filters.datePreset,
    };
    if (filters.search.trim() && activeTab !== 'upad') {
      params.search = filters.search.trim();
    }
    if (activeTab === 'ledger') {
      params.transactionType = filters.transactionType;
    }
    if (filters.datePreset === 'custom') {
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
    }
    return params;
  }, [filters, activeTab]);

  const summaryParams = useMemo(() => {
    const p = { datePreset: filters.datePreset };
    if (filters.datePreset === 'custom') {
      if (filters.startDate) p.startDate = filters.startDate;
      if (filters.endDate) p.endDate = filters.endDate;
    }
    return p;
  }, [filters.datePreset, filters.startDate, filters.endDate]);

  const { data: summaryRes, isLoading: summaryLoading } =
    useKarigarSummaryQuery(summaryParams);

  const incomeQuery = useKarigarIncomeQuery(queryParams, activeTab === 'income');
  const upadQuery = useWithdrawalsQuery(queryParams, activeTab === 'upad');
  const ledgerQuery = useKarigarLedgerQuery(queryParams, activeTab === 'ledger');

  const createMutation = useCreateWithdrawalMutation();
  const updateMutation = useUpdateWithdrawalMutation();
  const deleteMutation = useDeleteWithdrawalMutation();

  const overall = summaryRes?.data?.overall || {
    totalProductionWeight: 0,
    totalLabourIncome: 0,
    totalUpad: 0,
    pendingBalance: 0,
    advancePaid: 0,
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.datePreset !== 'all_time' ||
      filters.startDate ||
      filters.endDate ||
      filters.transactionType !== 'all'
  );

  const updateFilter = (patch) => {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setFilters((prev) => ({
      ...prev,
      sortBy: 'date',
      sortOrder: tabId === 'ledger' ? 'asc' : 'desc',
      page: 1,
    }));
  };

  const handleResetFilters = () => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      sortOrder: activeTab === 'ledger' ? 'asc' : 'desc',
      limit: prev.limit,
    }));
  };

  const handleOpenCreate = () => {
    setEditingWithdrawal(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingWithdrawal(record);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editingWithdrawal?._id) {
        const res = await updateMutation.mutateAsync({
          id: editingWithdrawal._id,
          payload: values,
        });
        if (res?.meta?.exceedsPendingBalance) {
          toast.warning(
            'Upad updated (Advance Paid)',
            `Remaining balance is ${formatINR(res.meta.remainingBalanceAfter)}`
          );
        } else {
          toast.success('Upad withdrawal updated');
        }
      } else {
        const res = await createMutation.mutateAsync(values);
        if (res?.meta?.exceedsPendingBalance) {
          toast.warning(
            'Upad recorded (Advance Paid)',
            `Advance paid: ${formatINR(res.meta.advancePaidAmount)}`
          );
        } else {
          toast.success('Upad withdrawal recorded');
        }
      }
      setFormOpen(false);
      setEditingWithdrawal(null);
    } catch (err) {
      toast.error('Unable to save withdrawal', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingWithdrawal?._id) return;
    try {
      await deleteMutation.mutateAsync(deletingWithdrawal._id);
      toast.success('Upad withdrawal deleted');
      setDeletingWithdrawal(null);
    } catch (err) {
      toast.error('Unable to delete withdrawal', getErrorMessage(err));
    }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportKarigarExcel({ ...queryParams, tab: activeTab });
      toast.success('Labour Excel exported');
    } catch (err) {
      toast.error('Export failed', getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const incomeColumns = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatDateDDMMYYYY(row.date)}
        </span>
      ),
    },
    {
      key: 'partyName',
      header: 'Party Name',
      sortable: true,
      cellClassName: 'font-medium text-slate-900',
    },
    {
      key: 'itemName',
      header: 'Item Name',
      sortable: true,
    },
    {
      key: 'weight',
      header: 'Weight',
      sortable: true,
      align: 'right',
      render: (row) => <WeightDisplay value={row.weight} />,
    },
    {
      key: 'labourRate',
      header: 'Labour Rate',
      sortable: true,
      align: 'right',
      render: (row) => <AmountDisplay value={row.labourRate} tone="muted" />,
    },
    {
      key: 'labourAmount',
      header: 'Labour Amount',
      sortable: true,
      align: 'right',
      render: (row) => (
        <AmountDisplay
          value={row.labourAmount}
          tone="positive"
          className="font-semibold"
        />
      ),
    },
  ];

  const upadColumns = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatDateDDMMYYYY(row.date)}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      align: 'right',
      render: (row) => (
        <AmountDisplay value={row.amount} className="font-semibold" />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Edit withdrawal on ${formatDateDDMMYYYY(row.date)}`}
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete withdrawal on ${formatDateDDMMYYYY(row.date)}`}
            onClick={() => setDeletingWithdrawal(row)}
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  const ledgerColumns = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatDateDDMMYYYY(row.date)}
        </span>
      ),
    },
    {
      key: 'transactionType',
      header: 'Type',
      render: (row) =>
        row.transactionType === 'income' ? (
          <Badge variant="success">Income</Badge>
        ) : (
          <Badge variant="warning">Upad</Badge>
        ),
    },
    {
      key: 'description',
      header: 'Description',
      cellClassName: 'text-slate-800',
    },
    {
      key: 'income',
      header: 'Income',
      align: 'right',
      render: (row) =>
        row.income > 0 ? (
          <AmountDisplay value={row.income} tone="positive" />
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: 'upad',
      header: 'Upad',
      align: 'right',
      render: (row) =>
        row.upad > 0 ? (
          <AmountDisplay value={row.upad} tone="warning" />
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: 'runningBalance',
      header: 'Running Balance',
      align: 'right',
      render: (row) => (
        <AmountDisplay
          value={row.runningBalance}
          tone="auto"
          className="font-semibold"
        />
      ),
    },
  ];

  const activeQuery =
    activeTab === 'income'
      ? incomeQuery
      : activeTab === 'upad'
      ? upadQuery
      : ledgerQuery;

  const records = activeQuery.data?.data || [];
  const pagination = activeQuery.data?.meta?.pagination || {
    page: filters.page,
    limit: filters.limit,
    totalRecords: 0,
    totalPages: 1,
  };

  const ledgerPeriod = ledgerQuery.data?.meta?.period || {
    hasDateFilter: false,
    openingBalance: 0,
    income: 0,
    upad: 0,
    closingBalance: overall.pendingBalance,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Labour Management"
        description="Labour earnings derived from Sales, Upad withdrawals, and running balance."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Labour' },
        ]}
        actions={
          <>
            <ExportButton
              onClick={handleExport}
              isExporting={isExporting}
              disabled={pagination.totalRecords === 0}
            />
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>Record Upad</span>
            </Button>
          </>
        }
      />

      {/* Overall Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Production Weight"
          value={<WeightDisplay value={overall.totalProductionWeight} />}
          subtitle="Derived from all Sales"
          icon={Scale}
          isLoading={summaryLoading}
        />
        <StatCard
          title="Total Labour Income"
          value={<AmountDisplay value={overall.totalLabourIncome} tone="positive" />}
          subtitle="Sum of Sales labour amounts"
          icon={IndianRupee}
          tone="positive"
          isLoading={summaryLoading}
        />
        <StatCard
          title="Total Upad (Withdrawals)"
          value={<AmountDisplay value={overall.totalUpad} />}
          subtitle="Total withdrawals paid"
          icon={Wallet}
          isLoading={summaryLoading}
        />
        <StatCard
          title={
            overall.pendingBalance < 0
              ? 'Advance Paid'
              : 'Current Pending Balance'
          }
          value={
            <AmountDisplay
              value={
                overall.pendingBalance < 0
                  ? overall.advancePaid
                  : overall.pendingBalance
              }
              tone={overall.pendingBalance < 0 ? 'negative' : 'warning'}
            />
          }
          subtitle={
            overall.pendingBalance < 0
              ? 'Paid ahead of earned labour'
              : 'Total Labour Income − Total Upad'
          }
          icon={Hammer}
          tone={overall.pendingBalance < 0 ? 'danger' : 'warning'}
          isLoading={summaryLoading}
        />
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Labour views"
        className="flex overflow-x-auto flex-nowrap gap-1 border-b border-slate-200"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                'whitespace-nowrap px-4 py-2.5 text-sm font-medium border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <FilterBar
        search={activeTab !== 'upad' ? filters.search : undefined}
        onSearchChange={
          activeTab !== 'upad'
            ? (val) => updateFilter({ search: val })
            : undefined
        }
        datePreset={filters.datePreset}
        startDate={filters.startDate}
        endDate={filters.endDate}
        onDatePresetChange={(val) =>
          updateFilter({
            datePreset: val,
            ...(val !== 'custom' ? { startDate: '', endDate: '' } : {}),
          })
        }
        onStartDateChange={(val) => updateFilter({ startDate: val })}
        onEndDateChange={(val) => updateFilter({ endDate: val })}
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {activeTab === 'ledger' && (
          <Select
            value={filters.transactionType}
            onChange={(e) => updateFilter({ transactionType: e.target.value })}
            aria-label="Filter by transaction type"
            className="w-full sm:w-44"
          >
            <option value="all">All Transactions</option>
            <option value="income">Income Only</option>
            <option value="upad">Upad Only</option>
          </Select>
        )}
      </FilterBar>

      {/* Period Balance Breakdown for Complete Ledger */}
      {activeTab === 'ledger' && (
        <Card className="shadow-sm bg-white">
          <CardContent className="p-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">
                  Current Overall Pending
                </p>
                <AmountDisplay
                  value={overall.pendingBalance}
                  tone="auto"
                  className="text-base font-semibold"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Period Opening Balance
                </p>
                <AmountDisplay
                  value={ledgerPeriod.openingBalance}
                  tone="auto"
                  className="text-base font-semibold"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Period Income</p>
                <AmountDisplay
                  value={ledgerPeriod.income}
                  tone="positive"
                  className="text-base font-semibold"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Period Upad</p>
                <AmountDisplay
                  value={ledgerPeriod.upad}
                  tone="warning"
                  className="text-base font-semibold"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Period Closing Balance
                </p>
                <AmountDisplay
                  value={ledgerPeriod.closingBalance}
                  tone="auto"
                  className="text-base font-semibold"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab Data Table */}
      <DataTable
        columns={
          activeTab === 'income'
            ? incomeColumns
            : activeTab === 'upad'
            ? upadColumns
            : ledgerColumns
        }
        data={records}
        isLoading={activeQuery.isLoading}
        isError={activeQuery.isError}
        errorMessage={getErrorMessage(
          activeQuery.error,
          'Failed to load labour records.'
        )}
        onRetry={activeQuery.refetch}
        sortBy={filters.sortBy}
        sortOrder={filters.sortOrder}
        onSort={(field, order) =>
          setFilters((prev) => ({
            ...prev,
            sortBy: field,
            sortOrder: order,
            page: 1,
          }))
        }
        emptyTitle={
          activeTab === 'income'
            ? 'No labour income records'
            : activeTab === 'upad'
            ? 'No Upad withdrawals recorded'
            : 'No ledger transactions found'
        }
        emptyDescription={
          activeTab === 'income'
            ? 'Labour income appears automatically when sales entries are created.'
            : activeTab === 'upad'
            ? 'Click "Record Upad" to log a withdrawal.'
            : 'Adjust your date or transaction filters, or record a sale or Upad.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
          ) : activeTab === 'upad' ? (
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>Record Upad</span>
            </Button>
          ) : (
            <BookOpen className="h-4 w-4 text-slate-400" />
          )
        }
        pagination={
          <Pagination
            page={pagination.page}
            limit={pagination.limit}
            totalRecords={pagination.totalRecords}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => updateFilter({ page: nextPage })}
            onLimitChange={(nextLimit) =>
              updateFilter({ limit: nextLimit, page: 1 })
            }
          />
        }
      />

      <WithdrawalFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingWithdrawal(null);
        }}
        initialData={editingWithdrawal}
        currentPendingBalance={overall.pendingBalance}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingWithdrawal)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeletingWithdrawal(null);
        }}
        title="Delete Upad Withdrawal"
        description="Are you sure you want to delete this withdrawal? Deleting it will increase the pending labour balance."
        itemLabel={
          deletingWithdrawal
            ? `${formatDateDDMMYYYY(deletingWithdrawal.date)} · ${formatINR(deletingWithdrawal.amount)}`
            : ''
        }
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}
