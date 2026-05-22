import { create } from 'zustand';

interface PresenceState {
  statuses: Record<number, string>;
  unreadDMs: Record<number, number>;
  unreadChannels: Record<string, number>;
  setStatus: (userId: number, status: string) => void;
  setAllStatuses: (statuses: Record<number, string>) => void;
  setUnread: (userId: number, count: number) => void;
  incrementUnread: (userId: number) => void;
  clearUnread: (userId: number) => void;
  setChannelUnread: (channelId: string, count: number) => void;
  incrementChannelUnread: (channelId: string) => void;
  clearChannelUnread: (channelId: string) => void;
  clearAllUnreads: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  statuses: {},
  unreadDMs: {},
  unreadChannels: {},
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
  setChannelUnread: (channelId, count) =>
    set((state) => ({
      unreadChannels: { ...state.unreadChannels, [channelId]: count }
    })),
  incrementChannelUnread: (channelId) =>
    set((state) => ({
      unreadChannels: {
        ...state.unreadChannels,
        [channelId]: (state.unreadChannels[channelId] || 0) + 1
      }
    })),
  clearChannelUnread: (channelId) =>
    set((state) => {
      const newChannels = { ...state.unreadChannels };
      delete newChannels[channelId];
      return { unreadChannels: newChannels };
    }),
  clearAllUnreads: () => set({ unreadDMs: {}, unreadChannels: {} }),
}));
