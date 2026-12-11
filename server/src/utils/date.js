/**
 * Indian Business Timezone (Asia/Kolkata, IST = UTC+05:30) Date Utilities.
 *
 * Asia/Kolkata has a permanent +05:30 offset with no Daylight Saving Time.
 * Using explicit IST offset math guarantees deterministic date boundaries
 * regardless of the host machine's local timezone.
 */

export const BUSINESS_TIMEZONE = 'Asia/Kolkata';
export const IST_OFFSET_MINUTES = 330;
export const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const DATE_PRESETS = Object.freeze([
  'today',
  'yesterday',
  'this_week',
  'this_month',
  'last_month',
  'this_year',
  'all_time',
  'custom',
]);

/**
 * Validates and constructs a UTC Date for a given IST calendar year, month (1-12), day (1-31).
 * @param {number} year
 * @param {number} month 1-12
 * @param {number} day 1-31
 * @param {boolean} [endOfDay=false]
 * @returns {Date}
 */
export function buildISTDate(year, month, day, endOfDay = false) {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    throw new Error(`Invalid calendar date: ${year}-${month}-${day}`);
  }

  // Verify calendar validity (e.g. reject Feb 30 or Apr 31)
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Non-existent calendar date: ${year}-${month}-${day}`);
  }

  const utcMidnightMs = Date.UTC(
    year,
    month - 1,
    day,
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0
  );

  return new Date(utcMidnightMs - IST_OFFSET_MS);
}

/**
 * Extracts IST calendar parts from a Date instance.
 * @param {Date} [date=new Date()]
 */
export function getISTDateParts(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('Invalid Date instance');
  }
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1, // 1-12
    day: shifted.getUTCDate(), // 1-31
    dayOfWeek: shifted.getUTCDay(), // 0 (Sun) - 6 (Sat)
  };
}

/**
 * Parses a date input (Date, ISO string, YYYY-MM-DD, or DD/MM/YYYY) into a normalized
 * IST start-of-day Date (or preserves valid Date's IST day).
 * @param {Date | string} input
 * @returns {Date}
 */
export function parseTransactionDate(input) {
  if (input === undefined || input === null || input === '') {
    throw new Error('Date is required');
  }

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new Error('Invalid date');
    }
    const { year, month, day } = getISTDateParts(input);
    return buildISTDate(year, month, day, false);
  }

  if (typeof input !== 'string') {
    throw new Error('Invalid date format');
  }

  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Date is required');
  }

  // YYYY-MM-DD
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoDateMatch) {
    return buildISTDate(
      Number(isoDateMatch[1]),
      Number(isoDateMatch[2]),
      Number(isoDateMatch[3]),
      false
    );
  }

  // DD/MM/YYYY
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    return buildISTDate(
      Number(dmyMatch[3]),
      Number(dmyMatch[2]),
      Number(dmyMatch[1]),
      false
    );
  }

  // Full ISO timestamp
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date: ${trimmed}`);
  }
  const { year, month, day } = getISTDateParts(parsed);
  return buildISTDate(year, month, day, false);
}

/**
 * Formats a Date into DD/MM/YYYY in Asia/Kolkata timezone.
 * @param {Date | string} input
 * @returns {string}
 */
export function formatDateDDMMYYYY(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date for formatting');
  }
  const { year, month, day } = getISTDateParts(date);
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

/**
 * Formats a Date into YYYY-MM-DD in Asia/Kolkata timezone.
 * @param {Date | string} input
 * @returns {string}
 */
export function formatDateISO(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date for formatting');
  }
  const { year, month, day } = getISTDateParts(date);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Computes inclusive UTC Date bounds { start, end } corresponding to an IST date preset.
 * Week starts on Monday (standard Indian business week).
 *
 * @param {string} preset
 * @param {object} [options]
 * @param {Date} [options.now]
 * @param {string | Date} [options.startDate]
 * @param {string | Date} [options.endDate]
 * @returns {{ start: Date | null, end: Date | null }}
 */
export function getISTDateRange(preset = 'all_time', options = {}) {
  const now = options.now ? new Date(options.now) : new Date();
  if (Number.isNaN(now.getTime())) {
    throw new Error('Invalid reference date');
  }

  const { year, month, day, dayOfWeek } = getISTDateParts(now);

  switch (preset) {
    case 'all_time':
      return { start: null, end: null };

    case 'today':
      return {
        start: buildISTDate(year, month, day, false),
        end: buildISTDate(year, month, day, true),
      };

    case 'yesterday': {
      const todayStart = buildISTDate(year, month, day, false);
      const yParts = getISTDateParts(new Date(todayStart.getTime() - DAY_MS));
      return {
        start: buildISTDate(yParts.year, yParts.month, yParts.day, false),
        end: buildISTDate(yParts.year, yParts.month, yParts.day, true),
      };
    }

    case 'this_week': {
      // Monday = 1 ... Sunday = 0 (convert Sunday to 7)
      const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const todayStart = buildISTDate(year, month, day, false);
      const mondayParts = getISTDateParts(
        new Date(todayStart.getTime() - daysSinceMonday * DAY_MS)
      );
      const sundayParts = getISTDateParts(
        new Date(todayStart.getTime() + (6 - daysSinceMonday) * DAY_MS)
      );
      return {
        start: buildISTDate(mondayParts.year, mondayParts.month, mondayParts.day, false),
        end: buildISTDate(sundayParts.year, sundayParts.month, sundayParts.day, true),
      };
    }

    case 'this_month': {
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      return {
        start: buildISTDate(year, month, 1, false),
        end: buildISTDate(year, month, lastDay, true),
      };
    }

    case 'last_month': {
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
      return {
        start: buildISTDate(prevYear, prevMonth, 1, false),
        end: buildISTDate(prevYear, prevMonth, lastDay, true),
      };
    }

    case 'this_year':
      return {
        start: buildISTDate(year, 1, 1, false),
        end: buildISTDate(year, 12, 31, true),
      };

    case 'custom': {
      let start = null;
      let end = null;

      if (options.startDate) {
        const s = parseTransactionDate(options.startDate);
        const sp = getISTDateParts(s);
        start = buildISTDate(sp.year, sp.month, sp.day, false);
      }

      if (options.endDate) {
        const e = parseTransactionDate(options.endDate);
        const ep = getISTDateParts(e);
        end = buildISTDate(ep.year, ep.month, ep.day, true);
      }

      if (start && end && start > end) {
        throw new Error('startDate cannot be after endDate');
      }

      return { start, end };
    }

    default:
      throw new Error(`Unsupported date preset: ${preset}`);
  }
}
