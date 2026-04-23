import type { Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../shared/errors/app-error.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

/**
 * Middleware to authorize users based on their role.
 * @param roles Array of allowed role strings
 */
export const authorize = (roles: string[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('User not authenticated'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to perform this action'));
    }

    next();
  };
};
