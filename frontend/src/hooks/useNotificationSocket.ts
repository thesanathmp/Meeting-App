'use client';

import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore, Notification } from '@/store/notificationStore';
import { usePresenceStore } from '@/store/presenceStore';

// Notification sound using standard HTML5 Audio
function playNotificationSound() {
  try {
    const audio = new Audio('/Notification-sound.mp3');
    audio.play().catch(e => console.log('Audio play failed:', e));
  } catch {
    // Audio context not available — silently skip
  }
}

function playMessageReceivedSound() {
  try {
    const audio = new Audio('/Message received.mp3');
    audio.play().catch(e => console.log('Audio play failed:', e));
  } catch {
    // Silently skip
  }
}

/**
 * Hook that manages the socket connection for real-time notification delivery.
 * Connects to the server, joins the user's personal notification room,
 * and listens for incoming notifications.
 */
export function useNotificationSocket(options?: {
  onDirectMessage?: (msg: any) => void;
  onChannelMessage?: (msg: any) => void;
  onIncomingCall?: (data: any) => void;
  onCallAccepted?: (data: any) => void;
  onCallDeclined?: (data: any) => void;
  onCallCancelled?: (data: any) => void;
  onCallEnded?: (data: any) => void;
}) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const socketRef = useRef<Socket | null>(null);
  const { user, token, isAuthenticated } = useAuthStore();
  const { addNotification, fetchUnreadCount, fetchNotifications, deleteNotification } = useNotificationStore();
  const { setStatus, incrementUnread } = usePresenceStore();

  useEffect(() => {
    if (!isAuthenticated || !user || !token) return;

    // Derive socket URL from API URL
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
    const socketUrl = apiUrl.replace('/api/v1', '');

    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      // Join personal notification room and tenant room
      socket.emit('join-notifications', { 
        user_id: user.id,
        tenant_id: (user as any).tenant_id || (user as any).tenantId
      });
    });

    socket.on('user-status-changed', (data: { user_id: number, status: string }) => {
      setStatus(data.user_id, data.status);
    });

    socket.on('new-notification', async (notification: Notification) => {
      console.log('[Notification] Received:', notification);
      
      const { activeDMId, activeChannelId } = usePresenceStore.getState();
      const isDM = notification.data?.event_type === 'direct_message';
      const isChannel = notification.data?.event_type === 'channel_message';
      
      let isChatActive = false;
      if (isDM && notification.data?.sender_id) {
         if (activeDMId === Number(notification.data.sender_id) && typeof document !== 'undefined' && document.visibilityState === 'visible') {
            isChatActive = true;
         }
      } else if (isChannel && notification.data?.channel_id) {
         if (activeChannelId === notification.data.channel_id && typeof document !== 'undefined' && document.visibilityState === 'visible') {
            isChatActive = true;
         }
      }

      if (isChatActive) {
         // Do not show notification toast, sound, or native push for active chats
         // Also physically delete it so it doesn't clutter history upon refresh
         deleteNotification(notification.id);
         return;
      }

      addNotification(notification);
      
      // If it's a DM, increment unread count for that sender
      if (isDM && notification.data.sender_id) {
        console.log('[Presence] Incrementing unread for sender:', notification.data.sender_id);
        incrementUnread(notification.data.sender_id);
      }
      
      playNotificationSound();

      // Capacitor Native Notification Support
      if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform()) {
        try {
          // Dynamically import Capacitor plugins to avoid SSR issues or missing package errors
          const { LocalNotifications } = await import('@capacitor/local-notifications');
          
          const perm = await LocalNotifications.checkPermissions();
          if (perm.display !== 'granted') {
            await LocalNotifications.requestPermissions();
          }

          await LocalNotifications.schedule({
            notifications: [
              {
                title: notification.title || 'MeetingApp Notification',
                body: notification.description || 'You have a new update.',
                id: Math.floor(Math.random() * 100000),
                schedule: { at: new Date(Date.now() + 100) },
                sound: 'default',
                extra: notification.data
              }
            ]
          });
        } catch (error) {
          console.warn('[Capacitor] Notification plugin not available or failed:', error);
        }
      }
    });

    socket.on('new-direct-message', (msg: any) => {
      optionsRef.current?.onDirectMessage?.(msg);
      
      const { activeDMId } = usePresenceStore.getState();
      const isSenderSelf = Number(msg.sender_id || msg.user_id) === Number(user?.id);
      const isChatActive = activeDMId === Number(msg.sender_id || msg.user_id) && typeof document !== 'undefined' && document.visibilityState === 'visible';
      
      if (!isSenderSelf && !isChatActive) {
        playMessageReceivedSound();
      }
    });

    socket.on('new-channel-message', (msg: any) => {
      optionsRef.current?.onChannelMessage?.(msg);
      
      const { activeChannelId } = usePresenceStore.getState();
      const isSenderSelf = Number(msg.sender_id || msg.user_id) === Number(user?.id);
      const isChatActive = activeChannelId === msg.channel_id && typeof document !== 'undefined' && document.visibilityState === 'visible';

      if (!isSenderSelf && !isChatActive) {
        playMessageReceivedSound();
      }
    });

    socket.on('incoming-call', (data: any) => {
      optionsRef.current?.onIncomingCall?.(data);
    });

    socket.on('call-accepted', (data: any) => {
      optionsRef.current?.onCallAccepted?.(data);
    });

    socket.on('call-declined', (data: any) => {
      optionsRef.current?.onCallDeclined?.(data);
    });

    socket.on('call-cancelled', (data: any) => {
      optionsRef.current?.onCallCancelled?.(data);
    });

    socket.on('call-ended', (data: any) => {
      optionsRef.current?.onCallEnded?.(data);
    });

    // Initial fetch on mount
    fetchUnreadCount();
    fetchNotifications(1);

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, user?.id, token]);

  return socketRef;
}
