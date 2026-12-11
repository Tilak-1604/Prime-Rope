import { useMemo, useState } from 'react';
import {
  Hash,
  IndianRupee,
  Pencil,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { TableCell, TableRow } from '@/components/ui/table';
import {
  AmountDisplay,
  ConfirmDeleteDialog,
  DataTable,
  ExportButton,
  FilterBar,
  PageHeader,
  Pagination,
  StatCard,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { exportExpensesExcel } from '@/services/expenseService';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY } from '@/utils/format';
import { ExpenseFormDialog } from '@/features/expenses/ExpenseFormDialog';
import {
  useCreateExpenseMutation,
  useDeleteExpenseMutation,
  useExpenseSuggestionsQuery,
  useExpensesQuery,
  useUpdateExpenseMutation,
} from '@/features/expenses/useExpenses';

const INITIAL_FILTERS = {
  search: '',
  datePreset: 'all_time',
  startDate: '',
  endDate: '',
  expenseName: '',
  sortBy: 'date',
  sortOrder: 'desc',
  page: 1,
  limit: 20,
};

export default function ExpensesPage() {
  const { toast } = useToast();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const queryParams = useMemo(() => {
    const params = {
      page: filters.page,
      limit: filters.limit,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      datePreset: filters.datePreset,
    };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.expenseName) params.expenseName = filters.expenseName;
    if (filters.datePreset === 'custom') {
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
    }
    return params;
  }, [filters]);

  const { data, isLoading, isError, error, refetch } =
    useExpensesQuery(queryParams);
  const { data: suggestionsRes } = useExpenseSuggestionsQuery();

  const createMutation = useCreateExpenseMutation();
  const updateMutation = useUpdateExpenseMutation();
  const deleteMutation = useDeleteExpenseMutation();

  const records = data?.data || [];
  const pagination = data?.meta?.pagination || {
    page: filters.page,
    limit: filters.limit,
    totalRecords: 0,
    totalPages: 1,
  };
  const summary = data?.meta?.summary || {
    totalAmount: 0,
    count: 0,
    breakdown: [],
  };
  const suggestions = suggestionsRes?.data || { expenseNames: [] };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.datePreset !== 'all_time' ||
      filters.startDate ||
      filters.endDate ||
      filters.expenseName
  );

  const updateFilter = (patch) => {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  };

  const handleResetFilters = () => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      limit: prev.limit,
    }));
  };

  const handleOpenCreate = () => {
    setEditingRecord(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingRecord(record);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editingRecord?._id) {
        const res = await updateMutation.mutateAsync({
          id: editingRecord._id,
          payload: values,
        });
        if (res?.meta?.duplicateWarning) {
          toast.warning(
            'Expense updated',
            'A similar entry already exists for this date.'
          );
        } else {
          toast.success('Expense updated successfully');
        }
      } else {
        const res = await createMutation.mutateAsync(values);
        if (res?.meta?.duplicateWarning) {
          toast.warning(
            'Expense added',
            'A similar entry already exists for this date.'
          );
        } else {
          toast.success('Expense added successfully');
        }
      }
      setFormOpen(false);
      setEditingRecord(null);
    } catch (err) {
      toast.error('Unable to save expense', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord?._id) return;
    try {
      await deleteMutation.mutateAsync(deletingRecord._id);
      toast.success('Expense deleted successfully');
      setDeletingRecord(null);
    } catch (err) {
      toast.error('Unable to delete expense', getErrorMessage(err));
    }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportExpensesExcel(queryParams);
      toast.success('Expense Excel exported');
    } catch (err) {
      toast.error('Export failed', getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const columns = [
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
      key: 'expenseName',
      header: 'Expense Name',
      sortable: true,
      cellClassName: 'font-medium text-slate-900',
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
            aria-label={`Edit expense ${row.expenseName}`}
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete expense ${row.expenseName}`}
            onClick={() => setDeletingRecord(row)}
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense"
        description="Track daily business expenses with search, date filters, breakdown, and Excel export."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Expense' },
        ]}
        actions={
          <>
            <ExportButton
              onClick={handleExport}
              isExporting={isExporting}
              disabled={summary.count === 0}
            />
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>Add Expense</span>
            </Button>
          </>
        }
      />

      {/* Summary Cards reflecting the complete filtered dataset */}
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Expense Amount"
          value={<AmountDisplay value={summary.totalAmount} />}
          subtitle="Across all matching entries"
          icon={IndianRupee}
          isLoading={isLoading}
        />
        <StatCard
          title="Expense Entries"
          value={<span className="tabular-nums">{summary.count}</span>}
          subtitle="Filtered expense records"
          icon={Hash}
          isLoading={isLoading}
        />
      </div>

      <FilterBar
        search={filters.search}
        onSearchChange={(val) => updateFilter({ search: val })}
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
        <Select
          value={filters.expenseName}
          onChange={(e) => updateFilter({ expenseName: e.target.value })}
          aria-label="Filter by expense name"
          className="w-full sm:w-48"
        >
          <option value="">All Expense Names</option>
          {suggestions.expenseNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </FilterBar>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={summary.breakdown?.length ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <DataTable
            columns={columns}
            data={records}
            isLoading={isLoading}
            isError={isError}
            errorMessage={getErrorMessage(error, 'Failed to load expenses.')}
            onRetry={refetch}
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
              hasActiveFilters
                ? 'No expenses match these filters'
                : 'No expense records yet'
            }
            emptyDescription={
              hasActiveFilters
                ? 'Try clearing or adjusting your search, date range, or expense name filter.'
                : 'Add your first business expense entry to start tracking.'
            }
            emptyAction={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Button size="sm" onClick={handleOpenCreate}>
                  <Receipt className="h-4 w-4" />
                  <span>Add First Expense</span>
                </Button>
              )
            }
            footerRow={
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={2} className="font-semibold text-slate-700">
                  Filtered Total ({summary.count} entries)
                </TableCell>
                <TableCell className="text-right font-semibold text-slate-900">
                  <AmountDisplay value={summary.totalAmount} />
                </TableCell>
                <TableCell />
              </TableRow>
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
        </div>

        {summary.breakdown?.length > 0 && (
          <Card className="shadow-sm h-fit">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Expense-wise Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.breakdown.map((item) => {
                const sharePct =
                  summary.totalAmount > 0
                    ? Math.round((item.totalAmount / summary.totalAmount) * 100)
                    : 0;

                return (
                  <div
                    key={item.expenseName}
                    className="space-y-1 border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() =>
                          updateFilter({
                            expenseName:
                              filters.expenseName === item.expenseName
                                ? ''
                                : item.expenseName,
                          })
                        }
                        className="truncate text-left font-medium text-slate-800 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        title="Filter by this expense"
                      >
                        {item.expenseName}
                      </button>
                      <AmountDisplay
                        value={item.totalAmount}
                        className="text-sm font-semibold"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {item.count} {item.count === 1 ? 'entry' : 'entries'}
                      </span>
                      <span className="tabular-nums">{sharePct}%</span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>

      <ExpenseFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingRecord(null);
        }}
        initialData={editingRecord}
        suggestions={suggestions}
        existingRecords={records}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingRecord)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeletingRecord(null);
        }}
        title="Delete Expense Record"
        description="Are you sure you want to delete this expense entry? This action cannot be undone."
        itemLabel={
          deletingRecord
            ? `${formatDateDDMMYYYY(deletingRecord.date)} · ${deletingRecord.expenseName}`
            : ''
        }
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}
