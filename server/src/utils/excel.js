import ExcelJS from 'exceljs';
import {
  formatDateDDMMYYYY,
  getISTDateParts,
  getISTDateRange,
} from './date.js';

const FORMULA_PREFIX_RE = /^[\t\r ]*[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel injection) on user-entered text.
 * Preserves numbers, Dates, and booleans untouched.
 * @param {unknown} value
 * @returns {unknown}
 */
export function sanitizeExcelCell(value) {
  if (typeof value !== 'string') {
    return value;
  }
  if (FORMULA_PREFIX_RE.test(value)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Converts a Date into a UTC midnight Date matching its Asia/Kolkata calendar date
 * so Excel renders native date cells cleanly in dd/mm/yyyy format.
 * @param {Date | string} input
 * @returns {Date}
 */
export function toExcelISTDate(input) {
  const date = input instanceof Date ? input : new Date(input);
  const { year, month, day } = getISTDateParts(date);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatISTTimestampLabel(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const dmy = formatDateDDMMYYYY(d);
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return `${dmy}, ${time} IST`;
}

export function formatDateRangeLabel(query = {}) {
  const preset =
    query.datePreset ||
    (query.startDate || query.endDate ? 'custom' : 'all_time');

  const LABELS = {
    today: 'Today',
    yesterday: 'Yesterday',
    this_week: 'This Week',
    this_month: 'This Month',
    last_month: 'Last Month',
    this_year: 'This Year',
    all_time: 'All Time',
    custom: 'Custom Range',
  };

  try {
    const { start, end } = getISTDateRange(preset, {
      startDate: query.startDate,
      endDate: query.endDate,
    });
    if (!start && !end) return 'All Time';
    const startStr = start ? formatDateDDMMYYYY(start) : 'Beginning';
    const endStr = end ? formatDateDDMMYYYY(end) : 'Today';
    return `${LABELS[preset] || preset} (${startStr} to ${endStr})`;
  } catch {
    return LABELS[preset] || 'All Time';
  }
}

export function formatAppliedFiltersLabel(query = {}) {
  const parts = [];
  if (query.search) parts.push(`Search: "${query.search}"`);
  if (query.partyName) parts.push(`Party: ${query.partyName}`);
  if (query.itemName) parts.push(`Item: ${query.itemName}`);
  if (query.expenseName) parts.push(`Expense: ${query.expenseName}`);
  if (query.transactionType && query.transactionType !== 'all') {
    parts.push(`Type: ${query.transactionType}`);
  }
  return parts.length ? parts.join(' | ') : 'None';
}

export function createWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Business Hisab Management System';
  workbook.created = new Date();
  return workbook;
}

/**
 * Configures a worksheet with a 4-row metadata header, frozen column headers on row 6,
 * and typed column formatting.
 *
 * @param {import('exceljs').Workbook} workbook
 * @param {object} config
 * @param {string} config.sheetName
 * @param {string} config.title
 * @param {string} config.dateRangeLabel
 * @param {string} [config.filtersLabel='None']
 * @param {Array<{ header: string, key: string, width: number, type?: 'date' | 'currency' | 'weight' | 'number' | 'text' }>} config.columns
 */
export function setupReportSheet(
  workbook,
  {
    sheetName,
    title,
    dateRangeLabel,
    filtersLabel = 'None',
    columns,
  }
) {
  const sheet = workbook.addWorksheet(sheetName);

  // Set column definitions (widths & keys) without auto-writing row 1 headers
  sheet.columns = columns.map((col) => ({
    key: col.key,
    width: col.width,
  }));

  sheet.getRow(1).values = [title];
  sheet.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF0F172A' } };

  sheet.getRow(2).values = [`Date Range: ${dateRangeLabel}`];
  sheet.getRow(2).font = { size: 10, color: { argb: 'FF334155' } };

  sheet.getRow(3).values = [`Applied Filters: ${filtersLabel}`];
  sheet.getRow(3).font = { size: 10, color: { argb: 'FF334155' } };

  sheet.getRow(4).values = [`Generated: ${formatISTTimestampLabel()}`];
  sheet.getRow(4).font = { size: 10, italic: true, color: { argb: 'FF64748B' } };

  sheet.getRow(5).values = [];

  const headerRow = sheet.getRow(6);
  headerRow.values = columns.map((col) => col.header);
  headerRow.font = { bold: true, color: { argb: 'FF0F172A' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F5F9' },
  };
  headerRow.eachCell((cell) => {
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF94A3B8' } },
    };
  });

  sheet.views = [{ state: 'frozen', ySplit: 6 }];

  // Apply column number formats
  columns.forEach((col, idx) => {
    const excelCol = sheet.getColumn(idx + 1);
    if (col.type === 'currency') {
      excelCol.numFmt = '₹#,##0.00';
      excelCol.alignment = { horizontal: 'right' };
    } else if (col.type === 'weight') {
      excelCol.numFmt = '#,##0.###';
      excelCol.alignment = { horizontal: 'right' };
    } else if (col.type === 'number') {
      excelCol.numFmt = '#,##0';
      excelCol.alignment = { horizontal: 'right' };
    } else if (col.type === 'date') {
      excelCol.numFmt = 'dd/mm/yyyy';
    }
  });

  return sheet;
}

/**
 * Adds a sanitized data row to a sheet configured with setupReportSheet.
 * @param {import('exceljs').Worksheet} sheet
 * @param {Array<{ key: string, type?: string }>} columns
 * @param {Record<string, unknown>} rowData
 */
export function addSanitizedRow(sheet, columns, rowData) {
  const values = columns.map((col) => {
    const raw = rowData[col.key];
    if (
      col.type === 'date' &&
      raw &&
      (raw instanceof Date || /^\d{4}-\d{2}-\d{2}/.test(String(raw)))
    ) {
      return toExcelISTDate(raw);
    }
    return sanitizeExcelCell(raw ?? '');
  });
  return sheet.addRow(values);
}

/**
 * Adds a bold totals row at the bottom of a report worksheet.
 */
export function addStyledTotalRow(sheet, columns, rowData) {
  const row = addSanitizedRow(sheet, columns, rowData);
  row.font = { bold: true, color: { argb: 'FF0F172A' } };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8FAFC' },
  };
  row.eachCell((cell) => {
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'double', color: { argb: 'FF475569' } },
    };
  });
  return row;
}

export async function workbookToBuffer(workbook) {
  const buf = await workbook.xlsx.writeBuffer();
  return Buffer.from(buf);
}
