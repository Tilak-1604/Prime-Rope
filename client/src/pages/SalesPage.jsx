import { useMemo, useState } from 'react';
import {
  FileText,
  Hammer,
  Hash,
  IndianRupee,
  Pencil,
  Plus,
  Scale,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  WeightDisplay,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { exportSalesExcel } from '@/services/saleService';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY, formatINR, formatWeight } from '@/utils/format';
import { SaleFormDialog } from '@/features/sales/SaleFormDialog';
import { SaleBillDialog } from '@/features/sales/SaleBillDialog';
import {
  useCreateSaleMutation,
  useDeleteSaleMutation,
  useSaleSuggestionsQuery,
  useSalesQuery,
  useUpdateSaleMutation,
} from '@/features/sales/useSales';

const INITIAL_FILTERS = {
  search: '',
  datePreset: 'all_time',
  startDate: '',
  endDate: '',
  partyName: '',
  itemName: '',
  sortBy: 'date',
  sortOrder: 'desc',
  page: 1,
  limit: 20,
};

export default function SalesPage() {
  const { toast } = useToast();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [billRecord, setBillRecord] = useState(null);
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
    if (filters.partyName) params.partyName = filters.partyName;
    if (filters.itemName) params.itemName = filters.itemName;
    if (filters.datePreset === 'custom') {
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
    }
    return params;
  }, [filters]);

  const { data, isLoading, isError, error, refetch } =
    useSalesQuery(queryParams);
  const { data: suggestionsRes } = useSaleSuggestionsQuery();

  const createMutation = useCreateSaleMutation();
  const updateMutation = useUpdateSaleMutation();
  const deleteMutation = useDeleteSaleMutation();

  const records = data?.data || [];
  const pagination = data?.meta?.pagination || {
    page: filters.page,
    limit: filters.limit,
    totalRecords: 0,
    totalPages: 1,
  };
  const summary = data?.meta?.summary || {
    totalSalesAmount: 0,
    totalWeight: 0,
    totalLabourAmount: 0,
    count: 0,
  };
  const suggestions = suggestionsRes?.data || {
    partyNames: [],
    itemNames: [],
  };

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.datePreset !== 'all_time' ||
    filters.startDate ||
    filters.endDate ||
    filters.partyName ||
    filters.itemName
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
            'Sale updated',
            'A similar entry exists for this date. Labour balance updated.'
          );
        } else {
          toast.success(
            'Sale updated',
            'Sales and labour totals updated.'
          );
        }
      } else {
        const res = await createMutation.mutateAsync(values);
        if (res?.meta?.duplicateWarning) {
          toast.warning(
            'Sale added',
            'A similar entry exists for this date.'
          );
        } else {
          toast.success('Sale added successfully');
        }
      }
      setFormOpen(false);
      setEditingRecord(null);
    } catch (err) {
      toast.error('Unable to save sale', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord?._id) return;
    try {
      await deleteMutation.mutateAsync(deletingRecord._id);
      toast.success(
        'Sale deleted',
        'Labour balance has been recalculated.'
      );
      setDeletingRecord(null);
    } catch (err) {
      toast.error('Unable to delete sale', getErrorMessage(err));
    }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportSalesExcel(queryParams);
      toast.success('Sales Excel exported');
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
      key: 'partyName',
      header: 'Party Name',
      sortable: true,
      cellClassName: 'font-medium text-slate-900',
    },
    {
      key: 'itemName',
      header: 'Items',
      sortable: true,
      render: (row) => {
        if (Array.isArray(row.items) && row.items.length > 1) {
          return (
            <div className="space-y-0.5 text-xs">
              {row.items.map((it, idx) => (
                <div key={idx} className="text-slate-800">
                  <span className="font-medium">{it.itemName}</span>{' '}
                  <span className="text-muted-foreground tabular-nums">
                    ({formatWeight(it.weight)} × {formatINR(it.rate)} · L {formatINR(it.labourRate)})
                  </span>
                  {it.remark ? (
                    <span className="ml-1.5 text-slate-500">
                      — {it.remark}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          );
        }
        const singleRemark = row.items?.[0]?.remark;
        return singleRemark ? (
          <div>
            <div>{row.itemName}</div>
            <div className="text-xs text-slate-500">{singleRemark}</div>
          </div>
        ) : (
          row.itemName
        );
      },
    },
    {
      key: 'weight',
      header: 'Weight',
      sortable: true,
      align: 'right',
      render: (row) => <WeightDisplay value={row.weight} />,
    },
    {
      key: 'rate',
      header: 'Selling Rate',
      sortable: true,
      align: 'right',
      render: (row) => <AmountDisplay value={row.rate} tone="muted" />,
    },
    {
      key: 'total',
      header: 'Sales Total',
      sortable: true,
      align: 'right',
      render: (row) => (
        <AmountDisplay
          value={row.total}
          tone="positive"
          className="font-semibold"
        />
      ),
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
          tone="warning"
          className="font-medium"
        />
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
            title="Bill"
            aria-label={`Bill for ${row.partyName}`}
            onClick={() => setBillRecord(row)}
          >
            <FileText className="h-4 w-4 text-blue-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Edit sale for ${row.partyName}`}
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete sale for ${row.partyName}`}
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
        title="Sales"
        description="Record customer sales with per-entry selling rate and labour rate."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales' },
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
              <span>Add Sale</span>
            </Button>
          </>
        }
      />

      {/* Summary Cards reflecting the complete filtered dataset */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Sales Amount"
          value={<AmountDisplay value={summary.totalSalesAmount} tone="positive" />}
          subtitle="Across all matching sales"
          icon={IndianRupee}
          tone="positive"
          isLoading={isLoading}
        />
        <StatCard
          title="Total Sold Weight"
          value={<WeightDisplay value={summary.totalWeight} />}
          subtitle="Across all matching sales"
          icon={Scale}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Labour Amount"
          value={<AmountDisplay value={summary.totalLabourAmount} tone="warning" />}
          subtitle="Total labour earned"
          icon={Hammer}
          tone="warning"
          isLoading={isLoading}
        />
        <StatCard
          title="Transactions"
          value={<span className="tabular-nums">{summary.count}</span>}
          subtitle="Filtered sales entries"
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
          value={filters.partyName}
          onChange={(e) => updateFilter({ partyName: e.target.value })}
          aria-label="Filter by party"
          className="w-full sm:w-44"
        >
          <option value="">All Parties</option>
          {suggestions.partyNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>

        <Select
          value={filters.itemName}
          onChange={(e) => updateFilter({ itemName: e.target.value })}
          aria-label="Filter by item"
          className="w-full sm:w-44"
        >
          <option value="">All Items</option>
          {suggestions.itemNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        columns={columns}
        data={records}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getErrorMessage(error, 'Failed to load sales records.')}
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
            ? 'No sales match these filters'
            : 'No sales records yet'
        }
        emptyDescription={
          hasActiveFilters
            ? 'Try clearing or adjusting your search, date range, party, or item filters.'
            : 'Add your first customer sale to track revenue and labour income.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
          ) : (
            <Button size="sm" onClick={handleOpenCreate}>
              <TrendingUp className="h-4 w-4" />
              <span>Add First Sale</span>
            </Button>
          )
        }
        footerRow={
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={3} className="font-semibold text-slate-700">
              Filtered Totals ({summary.count} records)
            </TableCell>
            <TableCell className="text-right font-semibold text-slate-900">
              <WeightDisplay value={summary.totalWeight} />
            </TableCell>
            <TableCell />
            <TableCell className="text-right font-semibold text-emerald-700">
              <AmountDisplay value={summary.totalSalesAmount} tone="positive" />
            </TableCell>
            <TableCell />
            <TableCell className="text-right font-semibold text-amber-700">
              <AmountDisplay value={summary.totalLabourAmount} tone="warning" />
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

      <SaleFormDialog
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

      <SaleBillDialog
        open={Boolean(billRecord)}
        onOpenChange={(open) => {
          if (!open) setBillRecord(null);
        }}
        sale={billRecord}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingRecord)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeletingRecord(null);
        }}
        title="Delete Sale Record"
        description={
          deletingRecord
            ? `Are you sure you want to delete this sale? Deleting it will also reduce labour income by ${formatINR(deletingRecord.labourAmount)} and update the pending labour balance.`
            : 'Are you sure you want to delete this sale record?'
        }
        itemLabel={
          deletingRecord
            ? `${formatDateDDMMYYYY(deletingRecord.date)} · ${deletingRecord.partyName} · ${deletingRecord.itemName}`
            : ''
        }
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}
