import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  IndianRupee,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AmountDisplay,
  ConfirmDeleteDialog,
  DataTable,
  PageHeader,
  SearchInput,
  StatCard,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/utils/error';
import { formatINR } from '@/utils/format';
import { GstPartyFormDialog } from '@/features/gst/GstPartyFormDialog';
import {
  useCreateGstPartyMutation,
  useDeleteGstPartyMutation,
  useGstPartiesQuery,
  useUpdateGstPartyMutation,
} from '@/features/gst/useGstParties';

export default function PartyPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [deletingParty, setDeletingParty] = useState(null);

  const partiesQuery = useGstPartiesQuery(search ? { search } : {});
  const createMutation = useCreateGstPartyMutation();
  const updateMutation = useUpdateGstPartyMutation();
  const deleteMutation = useDeleteGstPartyMutation();

  const records = partiesQuery.data?.data?.records || [];
  const summary = partiesQuery.data?.data?.summary || {
    totalParties: 0,
    totalSalesAmount: 0,
    totalPaidAmount: 0,
    totalPendingAmount: 0,
  };

  const handleOpenAdd = () => {
    setEditingParty(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (party) => {
    setEditingParty(party);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editingParty?._id) {
        await updateMutation.mutateAsync({
          id: editingParty._id,
          payload: values,
        });
        toast.success('Party updated successfully');
      } else {
        await createMutation.mutateAsync(values);
        toast.success('Party added successfully');
      }
      setFormOpen(false);
      setEditingParty(null);
    } catch (err) {
      toast.error('Unable to save party', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingParty?._id) return;
    try {
      await deleteMutation.mutateAsync(deletingParty._id);
      toast.success('Party deleted successfully');
      setDeletingParty(null);
    } catch (err) {
      toast.error('Unable to delete party', getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'partyName',
      header: 'Party Name',
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/party/${row._id}`)}
          className="text-left font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <div>{row.partyName}</div>
          {row.address ? (
            <div className="text-xs font-normal text-muted-foreground truncate max-w-xs">
              {row.address}
            </div>
          ) : null}
        </button>
      ),
    },
    {
      key: 'gstNumber',
      header: 'GST Number',
      cellClassName: 'font-mono text-xs sm:text-sm text-slate-700',
    },
    {
      key: 'totalSalesAmount',
      header: 'Total Sales',
      align: 'right',
      render: (row) => (
        <div>
          <AmountDisplay value={row.totalSalesAmount} />
          <div className="text-[11px] text-muted-foreground">
            {row.salesCount || 0} {row.salesCount === 1 ? 'sale' : 'sales'}
          </div>
        </div>
      ),
    },
    {
      key: 'totalPaidAmount',
      header: 'Payment Received',
      align: 'right',
      render: (row) => (
        <div>
          <AmountDisplay value={row.totalPaidAmount} tone="positive" />
          <div className="text-[11px] text-muted-foreground">
            {row.paymentCount || 0}{' '}
            {row.paymentCount === 1 ? 'entry' : 'entries'}
          </div>
        </div>
      ),
    },
    {
      key: 'pendingAmount',
      header: 'Still to Claim',
      align: 'right',
      render: (row) => {
        const pending = Number(row.pendingAmount) || 0;
        if (pending < 0) {
          return (
            <span className="font-semibold text-emerald-700 tabular-nums">
              Advance {formatINR(Math.abs(pending))}
            </span>
          );
        }
        return (
          <AmountDisplay
            value={pending}
            tone={pending > 0 ? 'warning' : 'neutral'}
            className="font-semibold"
          />
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(`/party/${row._id}`)}
          >
            <span>Payments</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Edit party ${row.partyName}`}
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete party ${row.partyName}`}
            onClick={() => setDeletingParty(row)}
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
        title="Party"
        description="Click any party to add payment entries and view the remaining amount to claim from Sales."
        actions={
          <Button type="button" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" />
            <span>Add Party</span>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Saved Parties"
          value={<span className="tabular-nums">{records.length}</span>}
          subtitle="Party directory"
          icon={Users}
          isLoading={partiesQuery.isLoading}
        />
        <StatCard
          title="Total Sales"
          value={<AmountDisplay value={summary.totalSalesAmount} />}
          subtitle="Across listed parties"
          icon={TrendingUp}
          isLoading={partiesQuery.isLoading}
        />
        <StatCard
          title="Total Received"
          value={
            <AmountDisplay value={summary.totalPaidAmount} tone="positive" />
          }
          subtitle="Sum of party payments"
          icon={Wallet}
          tone="positive"
          isLoading={partiesQuery.isLoading}
        />
        <StatCard
          title="Total Still to Claim"
          value={
            summary.totalPendingAmount < 0 ? (
              <span className="text-emerald-700 tabular-nums">
                Advance {formatINR(Math.abs(summary.totalPendingAmount))}
              </span>
            ) : (
              <AmountDisplay
                value={summary.totalPendingAmount}
                tone={summary.totalPendingAmount > 0 ? 'warning' : 'neutral'}
              />
            )
          }
          subtitle="Sales − Received"
          icon={IndianRupee}
          tone={summary.totalPendingAmount > 0 ? 'warning' : 'default'}
          isLoading={partiesQuery.isLoading}
        />
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        className="w-full sm:max-w-sm"
        ariaLabel="Search GST parties"
      />

      <DataTable
        columns={columns}
        data={records}
        onRowClick={(row) => navigate(`/party/${row._id}`)}
        isLoading={partiesQuery.isLoading}
        isError={partiesQuery.isError}
        errorMessage={getErrorMessage(
          partiesQuery.error,
          'Failed to load saved parties.'
        )}
        onRetry={() => partiesQuery.refetch()}
        emptyTitle="No GST parties added yet"
        emptyDescription="Click Add Party to save a party name, GST number, and address."
        emptyAction={
          <Button type="button" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" />
            <span>Add Party</span>
          </Button>
        }
      />

      <GstPartyFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingParty(null);
        }}
        initialData={editingParty}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingParty)}
        onOpenChange={(open) => {
          if (!open) setDeletingParty(null);
        }}
        title="Delete GST Party"
        description={
          deletingParty
            ? `Are you sure you want to delete ${deletingParty.partyName} (${deletingParty.gstNumber})? This will also delete its recorded payment entries.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}
