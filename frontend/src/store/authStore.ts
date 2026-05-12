import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/types/user';

interface AuthState {
  token: string | null;
  user: User | null;
  tenant: any | null;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  setAuth: (token: string, user: User) => void;
  setTenant: (tenant: any) => void;
  checkAuth: () => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      tenant: null,
      isAuthenticated: false,
      hasHydrated: false,
      setAuth: (token, user) => set({ token, user, isAuthenticated: true }),
      setTenant: (tenant) => {
        set({ tenant });
        if (tenant?.name) {
          document.cookie = `tenant_name=${encodeURIComponent(tenant.name)}; path=/; max-age=31536000; SameSite=Lax`;
        } else {
          document.cookie = `tenant_name=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
        }
      },
      checkAuth: async () => {
        const token = get().token;
        if (!token) return;
        try {
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache',
              'Expires': '0'
            }
          });
          const data = await res.json();
          if (data.success) {
            set({ user: data.data.user, isAuthenticated: true });
            
            // Also fetch tenant info if not already present
            if (!get().tenant) {
              const tenantRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/me`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              const tenantData = await tenantRes.json();
              if (tenantData.success) {
                set({ tenant: tenantData.data });
                if (tenantData.data.name) {
                  document.cookie = `tenant_name=${encodeURIComponent(tenantData.data.name)}; path=/; max-age=31536000; SameSite=Lax`;
                }
              }
            }
          } else {
            set({ token: null, user: null, tenant: null, isAuthenticated: false });
            document.cookie = `tenant_name=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
          }
        } catch (err) {
          set({ token: null, user: null, tenant: null, isAuthenticated: false });
          document.cookie = `tenant_name=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
        }
      },
      logout: () => {
        set({ token: null, user: null, tenant: null, isAuthenticated: false });
        document.cookie = `tenant_name=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      },
    }),
    {
      name: 'auth-storage',
      onRehydrateStorage: () => (state) => {
        if (state) state.hasHydrated = true;
      },
    }
  )
);
