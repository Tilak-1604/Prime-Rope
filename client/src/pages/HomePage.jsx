import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/utils/error';
import { formatINR } from '@/utils/format';
import { useKarigarSummaryQuery } from '@/features/karigar/useKarigar';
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

const QUICK_ACTIONS = [
  {
    id: 'purchase',
    title: 'Add Purchase',
    subtitle: 'Record supplier items, weight & rate',
    icon: ShoppingBag,
    accentClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'sale',
    title: 'Add Sale',
    subtitle: 'Record customer sale & labour rate',
    icon: TrendingUp,
    accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'expense',
    title: 'Add Expense',
    subtitle: 'Record daily business expenses',
    icon: Receipt,
    accentClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    id: 'upad',
    title: 'Add Upad',
    subtitle: 'Record labour withdrawal payment',
    icon: Wallet,
    accentClass: 'bg-slate-100 text-slate-800 border-slate-200',
  },
  {
    id: 'gst',
    title: 'GST Bill',
    subtitle: 'Create GST invoice & manage parties',
    icon: FileText,
    accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    to: '/gst-bill',
  },
];

export default function HomePage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeDialog, setActiveDialog] = useState(null);

  const labourSummary = useKarigarSummaryQuery({}, activeDialog === 'upad');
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

  const currentPendingBalance =
    labourSummary.data?.data?.overall?.pendingBalance ?? 0;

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

  return (
    <div className="space-y-8 py-2 animate-fade-slide-up">
      {/* Prime Rope Brand Showcase / Advertisement (Home Page Only) */}
      <section
        aria-label="Prime Rope"
        className="rounded-2xl border border-slate-800 bg-slate-900 px-6 py-7 sm:px-8 sm:py-9 text-white shadow-md"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <BrandLogo className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-contain ring-1 ring-white/15 bg-slate-800/60 p-1.5" />
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Trusted Manufacturing Quality
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Prime Rope
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
              High-strength PP, HDPE &amp; industrial ropes crafted for durability, reliability, and everyday business excellence.
            </p>
          </div>
        </div>
      </section>

      {/* 5 Primary Options */}
      <section aria-label="Primary actions">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() =>
                  action.to ? navigate(action.to) : setActiveDialog(action.id)
                }
                className="group text-left rounded-xl border border-slate-200 bg-white/95 p-6 shadow-sm card-interactive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-lg border ${action.accentClass}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors group-hover:bg-primary group-hover:text-white">
                    <Plus className="h-4 w-4" />
                  </span>
                </div>
                <h2 className="mt-5 text-lg font-semibold text-slate-900">
                  {action.title}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {action.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Reusable Dialogs */}
      <PurchaseFormDialog
        open={activeDialog === 'purchase'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        suggestions={
          purchaseSuggestions.data?.data || { partyNames: [], itemNames: [] }
        }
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
        suggestions={
          saleSuggestions.data?.data || { partyNames: [], itemNames: [] }
        }
        onSubmit={handleQuickSale}
        isSubmitting={createSale.isPending}
      />

      <WithdrawalFormDialog
        open={activeDialog === 'upad'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        currentPendingBalance={currentPendingBalance}
        onSubmit={handleQuickUpad}
        isSubmitting={createWithdrawal.isPending}
      />
    </div>
  );
}
