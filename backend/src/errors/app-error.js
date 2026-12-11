class AppError extends Error {
  constructor(status, code, message, details = undefined, headers = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

module.exports = { AppError };
