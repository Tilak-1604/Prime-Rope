import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  IndianRupee,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableCell, TableRow } from '@/components/ui/table';
import {
  AmountDisplay,
  ConfirmDeleteDialog,
  DataTable,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  WeightDisplay,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY, formatINR } from '@/utils/format';
import { cn } from '@/lib/utils';
import { PartyPaymentFormDialog } from '@/features/gst/PartyPaymentFormDialog';
import {
  useCreatePartyPaymentMutation,
  useDeletePartyPaymentMutation,
  useGstPartyDetailQuery,
  useUpdatePartyPaymentMutation,
} from '@/features/gst/useGstParties';

export default function PartyDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('payments');
  const [formOpen, setFormOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [deletingPayment, setDeletingPayment] = useState(null);

  const detailQuery = useGstPartyDetailQuery(id);
  const createPayment = useCreatePartyPaymentMutation();
  const updatePayment = useUpdatePartyPaymentMutation();
  const deletePayment = useDeletePartyPaymentMutation();

  const detail = detailQuery.data?.data;
  const party = detail?.party;
  const summary = detail?.summary || {
    totalSalesAmount: 0,
    salesCount: 0,
    totalPaidAmount: 0,
    paymentCount: 0,
    pendingAmount: 0,
  };
  const payments = detail?.payments || [];
  const sales = detail?.sales || [];
  const ledger = detail?.ledger || [];

  const handleOpenAdd = () => {
    setEditingPayment(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (payment) => {
    setEditingPayment(payment);
    setFormOpen(true);
  };

  const handleSubmitPayment = async (values) => {
    try {
      if (editingPayment?._id) {
        await updatePayment.mutateAsync({
          partyId: id,
          paymentId: editingPayment._id,
          payload: values,
        });
        toast.success('Payment entry updated');
      } else {
        await createPayment.mutateAsync({
          partyId: id,
          payload: values,
        });
        toast.success('Payment entry added');
      }
      setFormOpen(false);
      setEditingPayment(null);
    } catch (err) {
      toast.error('Unable to save payment', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPayment?._id) return;
    try {
      await deletePayment.mutateAsync({
        partyId: id,
        paymentId: deletingPayment._id,
      });
      toast.success('Payment entry deleted');
      setDeletingPayment(null);
    } catch (err) {
      toast.error('Unable to delete payment', getErrorMessage(err));
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="cards" rows={3} />
        <LoadingSkeleton rows={6} columns={4} />
      </div>
    );
  }

  if (detailQuery.isError || !party) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/party">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Party</span>
          </Link>
        </Button>
        <ErrorState
          message={getErrorMessage(
            detailQuery.error,
            'Failed to load party details.'
          )}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const paymentColumns = [
    {
      key: 'date',
      header: 'Date',
      render: (row) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatDateDDMMYYYY(row.date)}
        </span>
      ),
    },
    {
      key: 'remark',
      header: 'Note / Mode',
      render: (row) => row.remark || <span className="text-slate-400">—</span>,
    },
    {
      key: 'amount',
      header: 'Payment Received',
      align: 'right',
      render: (row) => (
        <AmountDisplay
          value={row.amount}
          tone="positive"
          className="font-semibold"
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
            aria-label="Edit payment entry"
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Delete payment entry"
            onClick={() => setDeletingPayment(row)}
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  const saleColumns = [
    {
      key: 'date',
      header: 'Date',
      render: (row) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatDateDDMMYYYY(row.date)}
        </span>
      ),
    },
    {
      key: 'billNo',
      header: 'Bill No.',
      render: (row) => row.billNo || <span className="text-slate-400">—</span>,
    },
    {
      key: 'itemName',
      header: 'Items',
      cellClassName: 'max-w-md whitespace-normal',
    },
    {
      key: 'weight',
      header: 'Weight',
      align: 'right',
      render: (row) => <WeightDisplay value={row.weight} />,
    },
    {
      key: 'total',
      header: 'Sales Amount',
      align: 'right',
      render: (row) => (
        <AmountDisplay value={row.total} className="font-semibold" />
      ),
    },
  ];

  const ledgerColumns = [
    {
      key: 'date',
      header: 'Date',
      render: (row) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatDateDDMMYYYY(row.date)}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) =>
        row.type === 'sale' ? (
          <Badge variant="default">Sale</Badge>
        ) : (
          <Badge variant="success">Payment</Badge>
        ),
    },
    {
      key: 'description',
      header: 'Details',
      cellClassName: 'max-w-md whitespace-normal text-slate-700',
    },
    {
      key: 'saleAmount',
      header: 'Sale (+)',
      align: 'right',
      render: (row) =>
        row.saleAmount > 0 ? (
          <AmountDisplay value={row.saleAmount} />
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: 'paidAmount',
      header: 'Received (−)',
      align: 'right',
      render: (row) =>
        row.paidAmount > 0 ? (
          <AmountDisplay value={row.paidAmount} tone="positive" />
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: 'runningBalance',
      header: 'To Claim Balance',
      align: 'right',
      render: (row) =>
        row.runningBalance < 0 ? (
          <span className="font-semibold text-emerald-700 tabular-nums">
            Advance {formatINR(Math.abs(row.runningBalance))}
          </span>
        ) : (
          <AmountDisplay
            value={row.runningBalance}
            tone={row.runningBalance > 0 ? 'warning' : 'neutral'}
            className="font-semibold"
          />
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={party.partyName}
        description={`GSTN: ${party.gstNumber}${party.address ? ` · ${party.address}` : ''}`}
        breadcrumbs={[
          { label: 'Party', to: '/party' },
          { label: party.partyName },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/party">
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Link>
            </Button>
            <Button type="button" size="sm" onClick={handleOpenAdd}>
              <Plus className="h-4 w-4" />
              <span>Add Payment</span>
            </Button>
          </div>
        }
      />

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Sales (From Sales)"
          value={<AmountDisplay value={summary.totalSalesAmount} />}
          subtitle={`${summary.salesCount} ${summary.salesCount === 1 ? 'sale' : 'sales'}`}
          icon={TrendingUp}
        />
        <StatCard
          title="Total Payment Received"
          value={
            <AmountDisplay value={summary.totalPaidAmount} tone="positive" />
          }
          subtitle={`${summary.paymentCount} ${summary.paymentCount === 1 ? 'entry' : 'entries'}`}
          icon={Wallet}
          tone="positive"
        />
        <StatCard
          title={
            summary.pendingAmount < 0
              ? 'Advance Payment Received'
              : 'Still to Claim'
          }
          value={
            summary.pendingAmount < 0 ? (
              <span className="text-emerald-700 tabular-nums">
                {formatINR(Math.abs(summary.pendingAmount))}
              </span>
            ) : (
              <AmountDisplay
                value={summary.pendingAmount}
                tone={summary.pendingAmount > 0 ? 'warning' : 'neutral'}
              />
            )
          }
          subtitle="Total Sales − Total Payment Received"
          icon={IndianRupee}
          tone={
            summary.pendingAmount < 0
              ? 'positive'
              : summary.pendingAmount > 0
              ? 'warning'
              : 'default'
          }
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <Button
          type="button"
          variant={activeTab === 'payments' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('payments')}
          className={cn(activeTab !== 'payments' && 'text-slate-600')}
        >
          <Wallet className="h-4 w-4" />
          <span>Payment Entries ({payments.length})</span>
        </Button>
        <Button
          type="button"
          variant={activeTab === 'sales' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('sales')}
          className={cn(activeTab !== 'sales' && 'text-slate-600')}
        >
          <TrendingUp className="h-4 w-4" />
          <span>Sales History ({sales.length})</span>
        </Button>
        <Button
          type="button"
          variant={activeTab === 'ledger' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('ledger')}
          className={cn(activeTab !== 'ledger' && 'text-slate-600')}
        >
          <BookOpen className="h-4 w-4" />
          <span>Complete Ledger ({ledger.length})</span>
        </Button>
      </div>

      {activeTab === 'payments' && (
        <DataTable
          columns={paymentColumns}
          data={payments}
          emptyTitle="No payment entries recorded yet"
          emptyDescription="Click Add Payment to record money received from this party (supports multiple partial entries)."
          emptyAction={
            <Button type="button" size="sm" onClick={handleOpenAdd}>
              <Plus className="h-4 w-4" />
              <span>Add First Payment</span>
            </Button>
          }
          footerRow={
            payments.length > 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={2} className="font-semibold text-slate-700">
                  Total Payment Received ({payments.length}{' '}
                  {payments.length === 1 ? 'entry' : 'entries'})
                </TableCell>
                <TableCell className="text-right font-semibold text-emerald-700">
                  <AmountDisplay
                    value={summary.totalPaidAmount}
                    tone="positive"
                  />
                </TableCell>
                <TableCell />
              </TableRow>
            ) : undefined
          }
        />
      )}

      {activeTab === 'sales' && (
        <DataTable
          columns={saleColumns}
          data={sales}
          emptyTitle="No sales found for this party"
          emptyDescription="Sales recorded under this party name in the Sales module will appear here automatically."
          footerRow={
            sales.length > 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="font-semibold text-slate-700">
                  Total Sales ({sales.length}{' '}
                  {sales.length === 1 ? 'sale' : 'sales'})
                </TableCell>
                <TableCell className="text-right font-semibold text-slate-900">
                  <AmountDisplay value={summary.totalSalesAmount} />
                </TableCell>
              </TableRow>
            ) : undefined
          }
        />
      )}

      {activeTab === 'ledger' && (
        <DataTable
          columns={ledgerColumns}
          data={ledger}
          emptyTitle="No transactions for this party yet"
          emptyDescription="Sales and payment entries for this party will appear chronologically here."
          footerRow={
            ledger.length > 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="font-semibold text-slate-700">
                  Overall Totals
                </TableCell>
                <TableCell className="text-right font-semibold text-slate-900">
                  <AmountDisplay value={summary.totalSalesAmount} />
                </TableCell>
                <TableCell className="text-right font-semibold text-emerald-700">
                  <AmountDisplay
                    value={summary.totalPaidAmount}
                    tone="positive"
                  />
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {summary.pendingAmount < 0 ? (
                    <span className="text-emerald-700 tabular-nums">
                      Advance {formatINR(Math.abs(summary.pendingAmount))}
                    </span>
                  ) : (
                    <AmountDisplay
                      value={summary.pendingAmount}
                      tone={summary.pendingAmount > 0 ? 'warning' : 'neutral'}
                    />
                  )}
                </TableCell>
              </TableRow>
            ) : undefined
          }
        />
      )}

      <PartyPaymentFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!createPayment.isPending && !updatePayment.isPending) {
            setFormOpen(open);
            if (!open) setEditingPayment(null);
          }
        }}
        partyName={party.partyName}
        initialData={editingPayment}
        currentPendingAmount={summary.pendingAmount}
        onSubmit={handleSubmitPayment}
        isSubmitting={createPayment.isPending || updatePayment.isPending}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingPayment)}
        onOpenChange={(open) => {
          if (!open && !deletePayment.isPending) setDeletingPayment(null);
        }}
        title="Delete Payment Entry"
        description={
          deletingPayment
            ? `Are you sure you want to delete this payment of ${formatINR(deletingPayment.amount)}?`
            : ''
        }
        itemLabel={
          deletingPayment
            ? `${formatDateDDMMYYYY(deletingPayment.date)}${deletingPayment.remark ? ` · ${deletingPayment.remark}` : ''}`
            : ''
        }
        onConfirm={handleConfirmDelete}
        isDeleting={deletePayment.isPending}
      />
    </div>
  );
}
