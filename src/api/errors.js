export class ApiError extends Error {
  constructor(status, message, { fields = {}, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields; // { 'path.to.field': 'message' }
    this.details = details;
  }
}
