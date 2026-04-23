import { useAuthStore } from '@/store/authStore';

export async function authenticatedFetch(url: string, options: RequestInit = {}) {
  const { token, logout } = useAuthStore.getState();

  if (!token) {
    console.warn(`AuthenticatedFetch blocked: No token for ${url}`);
    return null;
  }

  const headers: Record<string, string> = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  try {
    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
      // Global handling for expired/invalid tokens
      logout();
      window.location.href = '/sign-in';
      return null;
    }

    return response;
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}
