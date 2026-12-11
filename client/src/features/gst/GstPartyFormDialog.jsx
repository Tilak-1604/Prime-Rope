import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDialog } from '@/components/common';

const gstPartyFormSchema = z.object({
  partyName: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, 'Party name is required'),
  gstNumber: z
    .string()
    .transform((v) => v.trim().toUpperCase())
    .refine((v) => v.length > 0, 'GST number is required'),
  address: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, 'Address is required'),
});

export function GstPartyFormDialog({
  open,
  onOpenChange,
  initialData = null,
  onSubmit,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData?._id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(gstPartyFormSchema),
    defaultValues: {
      partyName: '',
      gstNumber: '',
      address: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        partyName: initialData.partyName || '',
        gstNumber: initialData.gstNumber || '',
        address: initialData.address || '',
      });
    } else {
      reset({
        partyName: '',
        gstNumber: '',
        address: '',
      });
    }
  }, [open, initialData, reset]);

  return (
    <FormDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
      title={isEditing ? 'Edit Party' : 'Add Party'}
      description="Store independent party details for GST billing."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="gst-party-name">Party Name</Label>
          <Input
            id="gst-party-name"
            type="text"
            maxLength={150}
            {...register('partyName')}
            disabled={isSubmitting}
          />
          {errors.partyName && (
            <p className="text-xs text-red-600">{errors.partyName.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="gst-party-number">Party&apos;s GST Number</Label>
          <Input
            id="gst-party-number"
            type="text"
            maxLength={20}
            className="uppercase"
            {...register('gstNumber')}
            disabled={isSubmitting}
          />
          {errors.gstNumber && (
            <p className="text-xs text-red-600">{errors.gstNumber.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="gst-party-address">Party&apos;s Address</Label>
          <textarea
            id="gst-party-address"
            rows={3}
            maxLength={500}
            {...register('address')}
            disabled={isSubmitting}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          />
          {errors.address && (
            <p className="text-xs text-red-600">{errors.address.message}</p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isEditing ? 'Update Party' : 'Save Party'}</span>
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
