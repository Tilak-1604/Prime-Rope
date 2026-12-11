/**
 * Extracts a clean, user-friendly error message from Axios, Zod, or JS errors.
 * @param {unknown} error
 * @param {string} [fallback='Something went wrong. Please try again.']
 * @returns {string}
 */
export function getErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!error) return fallback;

  if (typeof error === 'string') return error;

  if (Array.isArray(error.errors) && error.errors.length > 0) {
    const first = error.errors[0];
    if (first?.message) {
      return first.field ? `${first.field}: ${first.message}` : first.message;
    }
  }

  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.message) {
    return error.message;
  }

  return fallback;
}
