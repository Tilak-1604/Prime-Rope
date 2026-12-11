import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  Save,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '@/components/common';
import { useToast } from '@/hooks/useToast';
import { downloadJsonBackup } from '@/services/settingsService';
import { exportReportExcel } from '@/services/reportService';
import { getErrorMessage } from '@/utils/error';
import { formatDateDDMMYYYY } from '@/utils/format';
import {
  useRestoreBackupMutation,
  useSettingsQuery,
  useUpdatePreferencesMutation,
  useValidateBackupMutation,
} from '@/features/settings/useSettings';

export default function SettingsPage() {
  const { toast } = useToast();
  const settingsQuery = useSettingsQuery();
  const updatePrefs = useUpdatePreferencesMutation();
  const validateBackup = useValidateBackupMutation();
  const restoreBackup = useRestoreBackupMutation();

  const [businessName, setBusinessName] = useState('');
  const [isDownloadingJson, setIsDownloadingJson] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);

  // Restore state
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [parsedBackup, setParsedBackup] = useState(null);
  const [backupPreview, setBackupPreview] = useState(null);
  const [confirmRestore, setConfirmRestore] = useState(false);

  const settings = settingsQuery.data?.data;

  useEffect(() => {
    if (settings?.preferences?.businessName) {
      setBusinessName(settings.preferences.businessName);
    }
  }, [settings?.preferences?.businessName]);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    const trimmed = businessName.trim();
    if (!trimmed) {
      toast.error('Business name cannot be empty');
      return;
    }
    try {
      await updatePrefs.mutateAsync({ businessName: trimmed });
      toast.success('Business name updated');
    } catch (err) {
      toast.error('Failed to update preferences', getErrorMessage(err));
    }
  };

  const handleDownloadJson = async () => {
    try {
      setIsDownloadingJson(true);
      await downloadJsonBackup();
      toast.success('JSON backup downloaded');
    } catch (err) {
      toast.error('Backup failed', getErrorMessage(err));
    } finally {
      setIsDownloadingJson(false);
    }
  };

  const handleDownloadWorkbook = async () => {
    try {
      setIsDownloadingExcel(true);
      await exportReportExcel({
        reportType: 'overall_business',
        datePreset: 'all_time',
      });
      toast.success('7-sheet Excel workbook downloaded');
    } catch (err) {
      toast.error('Excel export failed', getErrorMessage(err));
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    setBackupPreview(null);
    setParsedBackup(null);
    setConfirmRestore(false);
    if (!file) {
      setUploadedFileName('');
      return;
    }

    setUploadedFileName(file.name);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await validateBackup.mutateAsync(json);
      setParsedBackup(json);
      setBackupPreview(res.data);
      toast.success('Backup file validated successfully');
    } catch (err) {
      toast.error('Invalid backup file', getErrorMessage(err));
    }
  };

  const handleExecuteRestore = async () => {
    if (!parsedBackup || !confirmRestore) return;
    try {
      const res = await restoreBackup.mutateAsync({
        confirmRestore: true,
        backup: parsedBackup,
      });
      toast.success(
        'Backup restored successfully',
        `Restored ${res.data?.restoredCounts?.total || 0} records.`
      );
      setParsedBackup(null);
      setBackupPreview(null);
      setUploadedFileName('');
      setConfirmRestore(false);
    } catch (err) {
      toast.error('Restore failed', getErrorMessage(err));
    }
  };

  if (settingsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Settings & Backup"
          description="Business preferences, system health, and JSON/Excel data backup."
          breadcrumbs={[
            { label: 'Dashboard', to: '/' },
            { label: 'Settings' },
          ]}
        />
        <LoadingSkeleton variant="cards" rows={4} />
      </div>
    );
  }

  if (settingsQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Settings & Backup"
          breadcrumbs={[
            { label: 'Dashboard', to: '/' },
            { label: 'Settings' },
          ]}
        />
        <ErrorState
          message={getErrorMessage(
            settingsQuery.error,
            'Failed to load settings.'
          )}
          onRetry={settingsQuery.refetch}
        />
      </div>
    );
  }

  const restoreSupported = Boolean(settings?.backupPolicy?.restoreSupported);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Backup"
        description="Business preferences, database health, record counts, and safe data backup tools."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Settings' },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Business Name Preference */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Business Preference</CardTitle>
            <CardDescription>
              Customize the business name displayed in your ledger navigation. Supports English & ગુજરાતી.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="business-name">Business Name</Label>
                <Input
                  id="business-name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  disabled={updatePrefs.isPending}
                />
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={updatePrefs.isPending}
              >
                {updatePrefs.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>Save Business Name</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Application & Regional Info */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">
              Application & Regional Information
            </CardTitle>
            <CardDescription>
              Configured accounting, currency, and localization standards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <dt className="text-muted-foreground">Application</dt>
              <dd className="font-medium">{settings?.application?.name}</dd>
              <dt className="text-muted-foreground">Version</dt>
              <dd className="font-medium">{settings?.application?.version}</dd>
              <dt className="text-muted-foreground">Currency</dt>
              <dd className="font-medium">Indian Rupees (INR ₹)</dd>
              <dt className="text-muted-foreground">Date Format</dt>
              <dd className="font-medium">{settings?.application?.dateFormat}</dd>
              <dt className="text-muted-foreground">Timezone</dt>
              <dd className="font-medium">{settings?.application?.timezone}</dd>
              <dt className="text-muted-foreground">Labour Mode</dt>
              <dd className="font-medium">{settings?.application?.karigarMode}</dd>
            </dl>
          </CardContent>
        </Card>

        {/* Database Health & Total Record Counts */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="text-base">
                Database Health & Record Counts
              </CardTitle>
              <CardDescription>
                Live MongoDB status and total stored business records.
              </CardDescription>
            </div>
            {settings?.database?.connected ? (
              <Badge variant="success">Connected</Badge>
            ) : (
              <Badge variant="destructive">Disconnected</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Database Name</dt>
              <dd className="font-medium">{settings?.database?.name || '—'}</dd>
              <dt className="text-muted-foreground">Atomic Transactions</dt>
              <dd className="font-medium">
                {settings?.database?.supportsTransactions
                  ? 'Supported (Replica Set)'
                  : 'Standalone (No Transactions)'}
              </dd>
            </dl>

            <div className="border-t pt-3 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-xs text-muted-foreground">Purchases</p>
                <p className="text-base font-semibold tabular-nums">
                  {settings?.counts?.purchases ?? 0}
                </p>
              </div>
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-xs text-muted-foreground">Expenses</p>
                <p className="text-base font-semibold tabular-nums">
                  {settings?.counts?.expenses ?? 0}
                </p>
              </div>
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-xs text-muted-foreground">Sales</p>
                <p className="text-base font-semibold tabular-nums">
                  {settings?.counts?.sales ?? 0}
                </p>
              </div>
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-xs text-muted-foreground">Upad</p>
                <p className="text-base font-semibold tabular-nums">
                  {settings?.counts?.withdrawals ?? 0}
                </p>
              </div>
              <div className="rounded-md bg-slate-100 p-2 col-span-2 sm:col-span-1">
                <p className="text-xs text-slate-600 font-medium">Total</p>
                <p className="text-base font-semibold tabular-nums text-slate-900">
                  {settings?.counts?.total ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Backup Tools */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Data Backup Tools</CardTitle>
            <CardDescription>
              Download a full JSON backup (preserving exact decimals, IDs, and dates) or the 7-sheet Excel workbook.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={handleDownloadJson}
                disabled={isDownloadingJson}
              >
                {isDownloadingJson ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>Download JSON Backup</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadWorkbook}
                disabled={isDownloadingExcel}
              >
                {isDownloadingExcel ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4" />
                )}
                <span>Export 7-Sheet Excel</span>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Store backups in a secure private location (cloud drive or external USB) regularly.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Safe Restore Workflow */}
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="h-4 w-4" />
                <span>Backup Validation & Restore</span>
              </CardTitle>
              <CardDescription className="mt-1">
                Validate any JSON backup file before modifying data. Destructive restore is disabled by default for safety.
              </CardDescription>
            </div>
            <Badge variant={restoreSupported ? 'warning' : 'secondary'}>
              {restoreSupported ? 'Restore Enabled' : 'Restore Disabled'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!restoreSupported && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
                <span>In-app destructive restore is disabled</span>
              </div>
              <p>{settings?.backupPolicy?.restoreDisabledReason}</p>
              <p className="text-amber-900">
                <strong>Safe Manual Procedure:</strong> To restore on a standalone MongoDB server, stop the app, take a snapshot with{' '}
                <code>mongodump</code>, and restore cleanly using{' '}
                <code>mongorestore</code> or <code>mongoimport</code> in a trusted private environment.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="backup-file-upload">
              Upload JSON Backup File (Validate & Preview)
            </Label>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                id="backup-file-upload"
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="max-w-sm cursor-pointer"
              />
              {uploadedFileName && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadedFileName}
                </span>
              )}
            </div>
          </div>

          {backupPreview && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm">
              <div className="flex items-center gap-2 font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>
                  Backup Validated (Schema v{backupPreview.schemaVersion} · Created{' '}
                  {formatDateDDMMYYYY(backupPreview.createdAt)})
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                <div className="rounded border bg-white p-2">
                  <p className="text-muted-foreground">Purchases</p>
                  <p className="font-semibold text-sm tabular-nums">
                    {backupPreview.counts.purchases}
                  </p>
                </div>
                <div className="rounded border bg-white p-2">
                  <p className="text-muted-foreground">Expenses</p>
                  <p className="font-semibold text-sm tabular-nums">
                    {backupPreview.counts.expenses}
                  </p>
                </div>
                <div className="rounded border bg-white p-2">
                  <p className="text-muted-foreground">Sales</p>
                  <p className="font-semibold text-sm tabular-nums">
                    {backupPreview.counts.sales}
                  </p>
                </div>
                <div className="rounded border bg-white p-2">
                  <p className="text-muted-foreground">Upad</p>
                  <p className="font-semibold text-sm tabular-nums">
                    {backupPreview.counts.withdrawals}
                  </p>
                </div>
                <div className="rounded border bg-white p-2">
                  <p className="text-muted-foreground">Total</p>
                  <p className="font-semibold text-sm tabular-nums">
                    {backupPreview.counts.total}
                  </p>
                </div>
              </div>

              {restoreSupported && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded p-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                    <p>
                      <strong>Destructive Action Warning:</strong> Restoring will replace all current Purchase, Expense, Sales, and Withdrawal records. A pre-restore backup will be created automatically before modifying the database.
                    </p>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={confirmRestore}
                      onChange={(e) => setConfirmRestore(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>
                      I understand this replaces existing records and want to restore this backup.
                    </span>
                  </label>

                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={!confirmRestore || restoreBackup.isPending}
                    onClick={handleExecuteRestore}
                  >
                    {restoreBackup.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Restore Database</span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
