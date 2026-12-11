/**
 * Standardized API success envelope helper.
 */
export class ApiResponse {
  /**
   * @param {number} statusCode
   * @param {unknown} data
   * @param {string} [message]
   * @param {Record<string, unknown>} [meta]
   */
  constructor(statusCode, data, message = 'Success', meta = undefined) {
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    if (meta !== undefined) {
      this.meta = meta;
    }
  }
}
