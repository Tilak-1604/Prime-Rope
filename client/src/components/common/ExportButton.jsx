import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ExportButton({
  onClick,
  isExporting = false,
  disabled = false,
  label = 'Export Excel',
  className,
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={disabled || isExporting}
      className={className}
    >
      {isExporting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
      <span>{isExporting ? 'Exporting...' : label}</span>
    </Button>
  );
}
