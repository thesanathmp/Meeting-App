'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

export function TitleManager() {
  const tenant = useAuthStore((state) => state.tenant);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    const baseTitle = "Meeting App";
    if (isAuthenticated && tenant?.name) {
      document.title = `${baseTitle} - ${tenant.name}`;
    } else {
      document.title = baseTitle;
    }
  }, [tenant, isAuthenticated]);

  return null;
}
