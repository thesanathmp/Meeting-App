import { create } from 'zustand';
import { authenticatedFetch } from '@/lib/api';

export interface Notification {
  id: string;
  tenant_id: number;
  user_id: number;
  type: 'email' | 'in_app' | 'push';
  title: string;
  body: string | null;
  data: Record<string, any>;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isOpen: boolean;
  isLoading: boolean;
  total: number;
  page: number;

  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  fetchNotifications: (page?: number) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  addNotification: (notification: Notification) => void;
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isOpen: false,
  isLoading: false,
  total: 0,
  page: 1,

  setOpen: (open) => set({ isOpen: open }),
  toggleOpen: () => set((s) => ({ isOpen: !s.isOpen })),

  fetchNotifications: async (page = 1) => {
    set({ isLoading: true });
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications?page=${page}&limit=20`
      );
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        set({
          notifications: page === 1 ? data.data.notifications : [...get().notifications, ...data.data.notifications],
          total: data.data.total,
          page,
        });
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/unread`
      );
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        set({ unreadCount: data.data.count });
      }
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  },

  markAsRead: async (id) => {
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${id}/read`,
        { method: 'PATCH' }
      );
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read_at: new Date().toISOString() } : n
          ),
          unreadCount: Math.max(0, s.unreadCount - 1),
        }));
      }
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  },

  markAllAsRead: async () => {
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/read-all`,
        { method: 'PATCH' }
      );
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        set((s) => ({
          notifications: s.notifications.map((n) => ({
            ...n,
            read_at: n.read_at || new Date().toISOString(),
          })),
          unreadCount: 0,
        }));
      }
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  },

  deleteNotification: async (id) => {
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${id}`,
        { method: 'DELETE' }
      );
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        set((s) => {
          const removed = s.notifications.find((n) => n.id === id);
          return {
            notifications: s.notifications.filter((n) => n.id !== id),
            unreadCount: removed && !removed.read_at ? Math.max(0, s.unreadCount - 1) : s.unreadCount,
            total: s.total - 1,
          };
        });
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  },

  addNotification: (notification) => {
    set((s) => {
      if (s.notifications.some((n) => n.id === notification.id)) {
        return s;
      }
      return {
        notifications: [notification, ...s.notifications],
        unreadCount: s.unreadCount + 1,
        total: s.total + 1,
      };
    });
  },
}));
