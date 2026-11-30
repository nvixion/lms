const { ZodError } = require('zod');
const AppError = require('../utils/AppError');
const { formatZodErrors } = require('./validate.middleware');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = formatZodErrors(err);
  }

  // 2. JWT Errors
  else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired. Please authenticate again.';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token. Please authenticate again.';
  }

  // 3. Express Body Parser JSON Syntax Error
  else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload received.';
  }

  // 4. Prisma Connection Errors (P1xxx)
  else if (err.code && typeof err.code === 'string' && err.code.startsWith('P1')) {
    statusCode = 503;
    message = 'Database service temporarily unavailable. Please retry.';
  }

  // 5. Prisma Known Request Errors (P2xxx)
  else if (err.code && typeof err.code === 'string' && err.code.startsWith('P2')) {
    switch (err.code) {
      case 'P2002': {
        statusCode = 409;
        const target = err.meta?.target;
        const field = Array.isArray(target) ? target.join(', ') : target || 'field';
        message = `A record with this ${field} already exists.`;
        errors = [
          {
            field: Array.isArray(target) ? target[0] : field,
            message: `Unique constraint violated on ${field}`,
          },
        ];
        break;
      }
      case 'P2025': {
        statusCode = 404;
        message = err.meta?.cause || 'Requested record was not found.';
        break;
      }
      case 'P2003': {
        statusCode = 400;
        const field = err.meta?.field_name || 'relation';
        message = `Foreign key constraint failed on ${field}.`;
        break;
      }
      case 'P2014': {
        statusCode = 400;
        message = 'The change you are trying to make would violate a required relation.';
        break;
      }
      default: {
        statusCode = 400;
        message = 'Database operation failed.';
        break;
      }
    }
  }

  // 6. Prisma Validation Error
  else if (err.name === 'PrismaClientValidationError') {
    statusCode = 400;
    message = 'Invalid data provided to database query.';
  }

  // Fallback for unexpected 500 errors in production
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    console.error('💥 Unhandled Error:', err);
  }

  const response = {
    success: false,
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
