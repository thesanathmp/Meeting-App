import { create } from 'zustand';

interface PresenceState {
  statuses: Record<number, string>;
  unreadDMs: Record<number, number>;
  setStatus: (userId: number, status: string) => void;
  setAllStatuses: (statuses: Record<number, string>) => void;
  setUnread: (userId: number, count: number) => void;
  incrementUnread: (userId: number) => void;
  clearUnread: (userId: number) => void;
  clearAllUnreads: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  statuses: {},
  unreadDMs: {},
  setStatus: (userId, status) => 
    set((state) => ({ 
      statuses: { ...state.statuses, [userId]: status } 
    })),
  setAllStatuses: (statuses) => set({ statuses }),
  setUnread: (userId, count) =>
    set((state) => ({
      unreadDMs: { ...state.unreadDMs, [userId]: count }
    })),
  incrementUnread: (userId) => 
    set((state) => ({
      unreadDMs: {
        ...state.unreadDMs,
        [userId]: (state.unreadDMs[userId] || 0) + 1
      }
    })),
  clearUnread: (userId) =>
    set((state) => {
      const newUnreads = { ...state.unreadDMs };
      delete newUnreads[userId];
      return { unreadDMs: newUnreads };
    }),
  clearAllUnreads: () => set({ unreadDMs: {} }),
}));
