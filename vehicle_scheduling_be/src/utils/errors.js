const { Log } = require('../../../logging-middleware/src/index.js');

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = 'AppError';
  }
}

class ValidationError extends AppError {
  constructor(message, details = {}) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
    this.details = details;
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

class ExternalServiceError extends AppError {
  constructor(message, statusCode = 502, details = {}) {
    super(message, statusCode, 'EXTERNAL_SERVICE_ERROR');
    this.name = 'ExternalServiceError';
    this.details = details;
  }
}

async function handleError(error, res) {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  
  if (error instanceof ValidationError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (error instanceof NotFoundError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (error instanceof UnauthorizedError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (error instanceof ExternalServiceError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (error.message) {
    message = error.message;
  }
  
  try {
    await Log('backend', 'error', 'handler', `Error: ${message}`);
  } catch (logError) {
    // Silent failure
  }
  
  const errorResponse = {
    success: false,
    error: {
      code,
      message
    }
  };
  
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(errorResponse));
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ExternalServiceError,
  handleError
};
