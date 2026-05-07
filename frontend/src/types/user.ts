export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  avatar_url?: string;
}

export type UserRole = 'superadmin' | 'admin' | 'user';
