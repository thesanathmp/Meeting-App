import type { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../core/env.js';
import { UnauthorizedError } from '../shared/errors/app-error.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

export const authenticate = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('No token provided'));
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2) {
    return next(new UnauthorizedError('Invalid authorization format'));
  }

  const token = parts[1];
  if (!token) {
    return next(new UnauthorizedError('Token missing from authorization header'));
  }

  try {
    // Explicitly cast to string to resolve stubborn 'string | undefined' type errors
    // despite the Zod validation in env.ts
    const decoded = jwt.verify(token, env.JWT_SECRET as string) as any;
    
    req.user = {
      id: decoded.id as number,
      tenant_id: decoded.tenant_id as number,
      role: decoded.role as string,
      name: decoded.name as string,
      email: decoded.email as string,
    };
    next();
  } catch (error: any) {
    console.error('JWT Verification Error:', error.message);
    next(new UnauthorizedError('Invalid or expired token'));
  }
};

/**
 * Restricts access to Super Admin accounts only.
 */
export const superadminOnly = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'superadmin') {
    return next(new UnauthorizedError('Forbidden: Super Admin access required'));
  }
  next();
};
