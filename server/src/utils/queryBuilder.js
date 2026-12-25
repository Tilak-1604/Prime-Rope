import { getISTDateRange } from './date.js';

/**
 * Escapes special RegExp characters to prevent ReDoS or invalid regex errors
 * on English and Gujarati user search input.
 * @param {string} value
 * @returns {string}
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a MongoDB $or case-insensitive regex filter across allowed text fields.
 * @param {string | undefined} search
 * @param {string[]} fields
 * @returns {Record<string, unknown> | null}
 */
export function buildSearchFilter(search, fields = []) {
  if (typeof search !== 'string' || !fields.length) {
    return null;
  }
  const trimmed = search.trim();
  if (!trimmed) {
    return null;
  }
  const pattern = new RegExp(escapeRegex(trimmed), 'i');
  return {
    $or: fields.map((field) => ({ [field]: pattern })),
  };
}

/**
 * Builds a MongoDB date range filter on `fieldName` (defaults to `date`)
 * using Asia/Kolkata boundaries.
 * @param {object} options
 * @param {string} [options.datePreset]
 * @param {string} [options.startDate]
 * @param {string} [options.endDate]
 * @param {string} [options.fieldName='date']
 * @param {Date} [options.now]
 */
export function buildDateRangeFilter({
  datePreset,
  startDate,
  endDate,
  fieldName = 'date',
  now,
} = {}) {
  const effectivePreset =
    datePreset || (startDate || endDate ? 'custom' : 'all_time');

  const { start, end } = getISTDateRange(effectivePreset, {
    startDate,
    endDate,
    now,
  });

  if (!start && !end) {
    return null;
  }

  const range = {};
  if (start) range.$gte = start;
  if (end) range.$lte = end;

  return { [fieldName]: range };
}

/**
 * Parses and validates sorting parameters against an explicit allowlist.
 * @param {object} query
 * @param {string[]} allowedFields
 * @param {Record<string, 1 | -1>} [defaultSort={ date: -1, createdAt: -1 }]
 * @returns {Record<string, 1 | -1>}
 */
export function parseSort(
  query = {},
  allowedFields = ['date', 'createdAt'],
  defaultSort = { date: -1, createdAt: -1 }
) {
  const { sortBy, sortOrder } = query;

  if (!sortBy || typeof sortBy !== 'string') {
    return defaultSort;
  }

  const field = sortBy.trim();
  if (!allowedFields.includes(field)) {
    return defaultSort;
  }

  const order =
    typeof sortOrder === 'string' && sortOrder.toLowerCase() === 'asc' ? 1 : -1;

  if (field === 'createdAt') {
    return { createdAt: order };
  }

  return { [field]: order, createdAt: -1 };
}

/**
 * Normalizes, deduplicates (case-insensitively), and sorts suggestion strings.
 * @param {Array<unknown>} values
 * @returns {string[]}
 */
export function dedupeSuggestionValues(values = []) {
  const seen = new Map();

  for (const val of values) {
    if (typeof val !== 'string') continue;
    const normalized = val.trim().replace(/\s+/g, ' ');
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, normalized);
    }
  }

  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}
