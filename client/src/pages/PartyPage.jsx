import { useState } from 'react';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  ConfirmDeleteDialog,
  DataTable,
  PageHeader,
  SearchInput,
  StatCard,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/utils/error';
import { GstPartyFormDialog } from '@/features/gst/GstPartyFormDialog';
import {
  useCreateGstPartyMutation,
  useDeleteGstPartyMutation,
  useGstPartiesQuery,
  useUpdateGstPartyMutation,
} from '@/features/gst/useGstParties';

export default function PartyPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [deletingParty, setDeletingParty] = useState(null);

  const partiesQuery = useGstPartiesQuery(search ? { search } : {});
  const createMutation = useCreateGstPartyMutation();
  const updateMutation = useUpdateGstPartyMutation();
  const deleteMutation = useDeleteGstPartyMutation();

  const records = partiesQuery.data?.data?.records || [];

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
      cellClassName: 'font-medium text-slate-900',
    },
    {
      key: 'gstNumber',
      header: 'GST Number',
      cellClassName: 'font-mono text-xs sm:text-sm text-slate-700',
    },
    {
      key: 'address',
      header: 'Address',
      cellClassName: 'text-slate-600 max-w-md whitespace-normal',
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
        description="Saved GST parties (separate from Sales module)."
        actions={
          <Button type="button" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" />
            <span>Add Party</span>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Saved GST Parties"
          value={<span className="tabular-nums">{records.length}</span>}
          subtitle="Independent from Sales module"
          icon={FileText}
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
            ? `Are you sure you want to delete ${deletingParty.partyName} (${deletingParty.gstNumber})?`
            : ''
        }
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}
