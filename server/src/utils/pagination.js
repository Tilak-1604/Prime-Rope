export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

/**
 * Parses and clamps pagination query parameters.
 * @param {{ page?: unknown, limit?: unknown }} query
 */
export function parsePagination(query = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : DEFAULT_PAGE;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, MAX_LIMIT)
      : DEFAULT_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

/**
 * Builds consistent pagination metadata for list responses.
 * @param {number} totalRecords
 * @param {number} page
 * @param {number} limit
 */
export function buildPaginationMeta(totalRecords, page, limit) {
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  return {
    page,
    limit,
    totalRecords,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
