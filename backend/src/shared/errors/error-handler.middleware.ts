import type { Request, Response, NextFunction } from 'express';
import { AppError } from './app-error.js';
import logger from '../utils/logger.js';

const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) => {
  let statusCode = 500;
  let message = 'Internal Server Error';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    message = err.message;
    
    // Sanitize database errors to prevent leaking schema or raw SQL
    if (message.includes('invalid input syntax for type uuid') || message.includes('invalid input syntax for type json')) {
      statusCode = 400;
      message = 'Invalid resource identifier format.';
    } else if (message.includes('duplicate key value violates unique constraint')) {
      statusCode = 409;
      message = 'A resource with this identifier already exists.';
    } else if (message.includes('foreign key constraint')) {
      statusCode = 400;
      message = 'This operation cannot be completed because of a dependency on another resource.';
    } else if (process.env.NODE_ENV === 'production' && !err.hasOwnProperty('isOperational')) {
      // For unhandled generic errors in production, hide the specific message
      message = 'An unexpected system error occurred.';
    }
  }

  logger.error(`${req.method} ${req.path} → ${statusCode}: ${err.message}`, {
    stack: err.stack,
    statusCode,
  });

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export default errorHandler;

