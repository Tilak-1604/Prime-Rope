export const BUSINESS_TIMEZONE = 'Asia/Kolkata';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const weightFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

/**
 * Formats a numeric value as Indian Rupees (INR) using en-IN grouping.
 * @param {number | string | null | undefined} value
 * @returns {string}
 */
export function formatINR(value) {
  if (value === null || value === undefined || value === '') {
    return inrFormatter.format(0);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(num);
}

/**
 * Formats a decimal weight value consistently with optional unit (default: kg).
 * @param {number | string | null | undefined} value
 * @param {string} [unit='kg']
 * @returns {string}
 */
export function formatWeight(value, unit = 'kg') {
  const num = Number(value);
  const formatted = Number.isFinite(num) ? weightFormatter.format(num) : '0';
  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Formats a Date or ISO string into DD/MM/YYYY in Asia/Kolkata timezone.
 * @param {Date | string | null | undefined} input
 * @returns {string}
 */
export function formatDateDDMMYYYY(input) {
  if (!input) return '—';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '—';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: BUSINESS_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);

  const day = parts.find((p) => p.type === 'day')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const year = parts.find((p) => p.type === 'year')?.value;

  return day && month && year ? `${day}/${month}/${year}` : '—';
}

/**
 * Returns YYYY-MM-DD for a Date (defaults to now) in Asia/Kolkata for <input type="date" />.
 * @param {Date | string} [input=new Date()]
 * @returns {string}
 */
export function toISTDateInputValue(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  return year && month && day ? `${year}-${month}-${day}` : '';
}

export const DATE_PRESET_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
];
