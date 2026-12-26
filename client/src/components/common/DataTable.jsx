import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LoadingSkeleton } from './LoadingSkeleton';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { SortableTableHeader } from './SortableTableHeader';
import { cn } from '@/lib/utils';

export function DataTable({
  columns = [],
  data = [],
  getRowKey = (row, idx) => row._id || idx,
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyAction,
  sortBy,
  sortOrder,
  onSort,
  footerRow,
  pagination,
  onRowClick,
  className,
}) {
  if (isLoading) {
    return <LoadingSkeleton rows={6} columns={Math.max(columns.length, 4)} />;
  }

  if (isError) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={cn('rounded-lg border bg-card shadow-sm overflow-hidden', className)}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => (
              <TableHead
                key={col.key}
                className={cn(
                  'whitespace-nowrap',
                  col.align === 'right' && 'text-right',
                  col.headerClassName
                )}
              >
                {col.sortable && onSort ? (
                  <SortableTableHeader
                    label={col.header}
                    field={col.sortField || col.key}
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={onSort}
                    align={col.align}
                  />
                ) : (
                  col.header
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.map((row, rowIndex) => (
            <TableRow
              key={getRowKey(row, rowIndex)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? 'cursor-pointer' : undefined}
            >
              {columns.map((col) => (
                <TableCell
                  key={col.key}
                  className={cn(
                    col.align === 'right' && 'text-right',
                    col.cellClassName
                  )}
                >
                  {col.render ? col.render(row, rowIndex) : row[col.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>

        {footerRow && <TableFooter>{footerRow}</TableFooter>}
      </Table>

      {pagination}
    </div>
  );
}
