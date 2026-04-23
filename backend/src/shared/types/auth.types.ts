import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    tenant_id: number;
    role: string;
    name: string;
    email: string;
  };
}
