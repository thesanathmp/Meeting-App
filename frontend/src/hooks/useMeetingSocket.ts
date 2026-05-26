import { useState, useEffect, useRef, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { User } from '@/types/user';
import { authenticatedFetch } from '@/lib/api';

interface UseMeetingSocketProps {
  meetingId: string;
  user: User | null;
  activeConnection: boolean;
  onMeetingEnded?: (reason?: string) => void;
  onRoleUpdated?: (data: any) => void;
  onFeatureUpdated?: (data: any) => void;
  onBreakoutStarted?: (data: any) => void;
  onParticipantMoved?: (data: any) => void;
  onBreakoutEnded?: () => void;
  onAudioStatusChanged?: (data: any) => void;
  onVideoStatusChanged?: (data: any) => void;
  onGuestWaiting?: (data: any) => void;
}

export function useMeetingSocket({
  meetingId,
  user,
  activeConnection,
  onMeetingEnded,
  onRoleUpdated,
  onFeatureUpdated,
  onBreakoutStarted,
  onParticipantMoved,
  onBreakoutEnded,
  onAudioStatusChanged,
  onVideoStatusChanged,
  onGuestWaiting
}: UseMeetingSocketProps) {
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [participantsInfo, setParticipantsInfo] = useState<any[]>([]);
  const [remotePresenterId, setRemotePresenterId] = useState<number | null>(null);
  const [annotationSettings, setAnnotationSettings] = useState({ enabled: true, internalOnly: false });
  const [meetingChannelId, setMeetingChannelId] = useState<string | null>(null);
  const [meetingInfo, setMeetingInfo] = useState<any>(null);

  // Use refs for callbacks to avoid re-triggering the effect
  const callbacksRef = useRef({
    onMeetingEnded,
    onRoleUpdated,
    onFeatureUpdated,
    onBreakoutStarted,
    onParticipantMoved,
    onBreakoutEnded,
    onAudioStatusChanged,
    onVideoStatusChanged,
    onGuestWaiting
  });

  useEffect(() => {
    callbacksRef.current = {
      onMeetingEnded,
      onRoleUpdated,
      onFeatureUpdated,
      onBreakoutStarted,
      onParticipantMoved,
      onBreakoutEnded,
      onAudioStatusChanged,
      onVideoStatusChanged,
      onGuestWaiting
    };
  });

  // Handle Socket Lifecycle — connects immediately (doesn't wait for Agora)
  useEffect(() => {
    if (!meetingId || !user?.id || socketRef.current) return;

    const socketBaseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace('/api/v1', '');
    const socket = io(socketBaseUrl, {
      reconnectionAttempts: 5,
      timeout: 10000,
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.emit('join-meeting', { 
      meeting_id: meetingId, 
      user_id: Number(user.id), 
      name: user.name 
    });

    socket.on('user-joined', (p: any) => {
      toast.success(`${p.name} joined the meeting`);
      setParticipantsInfo(prev => {
        if (prev.find(item => Number(item.user_id) === Number(p.user_id))) return prev;
        return [...prev, { user_id: Number(p.user_id), name: p.name, role: 'participant' }];
      });
    });

    socket.on('user-left', (p: any) => {
      toast.info(`${p.name} left the meeting`);
    });

    socket.on('meeting-ended', (data: any) => {
      callbacksRef.current.onMeetingEnded?.(data.reason);
    });

    socket.on('audio-status-changed', (data: any) => {
      callbacksRef.current.onAudioStatusChanged?.(data);
    });

    socket.on('video-status-changed', (data: any) => {
      callbacksRef.current.onVideoStatusChanged?.(data);
    });

    socket.on('role-updated', (data: any) => {
      setParticipantsInfo(prev => prev.map(p => Number(p.user_id) === Number(data.user_id) ? { ...p, role: data.role } : p));
      callbacksRef.current.onRoleUpdated?.(data);
    });

    socket.on('feature-updated', (data: any) => {
      callbacksRef.current.onFeatureUpdated?.(data);
    });

    socket.on('breakout-rooms-started', (data: any) => {
      // Update local participantsInfo with new room assignments
      if (data.assignments) {
        setParticipantsInfo(prev => prev.map(p => {
          const assignment = data.assignments.find((a: any) => Number(a.user_id) === Number(p.user_id));
          return assignment ? { ...p, breakout_room_id: assignment.room_id } : p;
        }));
      }
      callbacksRef.current.onBreakoutStarted?.(data);
    });

    socket.on('participant-moved', (data: any) => {
      // Update local participantsInfo for the specific user
      setParticipantsInfo(prev => prev.map(p => 
        Number(p.user_id) === Number(data.user_id) 
          ? { ...p, breakout_room_id: data.room_id } 
          : p
      ));
      callbacksRef.current.onParticipantMoved?.(data);
    });

    socket.on('breakout-rooms-ended', () => {
      // Clear all breakout room IDs
      setParticipantsInfo(prev => prev.map(p => ({ ...p, breakout_room_id: null })));
      callbacksRef.current.onBreakoutEnded?.();
    });

    socket.on('guest-waiting', (data: any) => {
      callbacksRef.current.onGuestWaiting?.(data);
    });

    socket.on('receive-chat-message', (msg: any) => {
      setMessages(prev => [...prev, msg]);
      const isMyMessage = Number(msg.user_id || msg.sender_id) === Number(user?.id);
      if (!isMyMessage) {
        try {
          const audio = new Audio('/Message received.mp3');
          audio.play().catch(e => console.log('Message sound blocked:', e));
        } catch {
          // Silently skip
        }
      }
    });

    socket.on('screen-share-started', (data: { user_id: number, name: string }) => {
      setRemotePresenterId(data.user_id);
      toast.info(`${data.name} is presenting their screen`);
    });

    socket.on('screen-share-stopped', () => {
      setRemotePresenterId(null);
    });

    socket.on('annotation-settings-updated', (data: any) => {
      setAnnotationSettings(data);
    });

    // Initial Fetch — run in parallel for speed
    const fetchData = async () => {
      try {
        const [mres, cres] = await Promise.all([
          authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}`),
          authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/meeting/${meetingId}`)
        ]);

        const mdata = await mres?.json();
        if (mdata?.success && mdata.data) {
          setMeetingInfo(mdata.data);
          if (mdata.data.participants) {
            setParticipantsInfo(mdata.data.participants);
          }
        }

        const cdata = await cres?.json();
        if (cdata?.success && cdata.data?.id) {
          const channelId = cdata.data.id;
          setMeetingChannelId(channelId);
          const hres = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels/${channelId}/messages?limit=50`);
          const hdata = await hres?.json();
          if (hdata?.success && hdata.data) {
            setMessages(hdata.data);
          }
        }
      } catch (err) {
        console.error('Failed to fetch initial meeting data:', err);
      }
    };

    fetchData();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [meetingId, user?.id]);

  const getParticipantName = (uid: string | number) => {
    const p = participantsInfo.find((p: any) => Number(p.user_id) === Number(uid));
    return p ? p.name : `User ${uid}`;
  };

  const getParticipantAvatar = (uid: string | number) => {
    const p = participantsInfo.find((p: any) => Number(p.user_id) === Number(uid));
    return p ? p.avatar_url : undefined;
  };

  const normalizedMessages = useMemo(() => {
    return messages.map((m: any) => {
      if (m.sender_id && m.content) {
        return {
          user_id: m.sender_id,
          name: getParticipantName(m.sender_id),
          text: m.content,
          timestamp: m.created_at
        };
      }
      return m;
    }).sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [messages, participantsInfo]);

  const sendMessage = async (chatInput: string) => {
    if (!socketRef.current || !chatInput.trim() || !meetingChannelId || !user) return;

    const text = chatInput.trim();

    // 1. Save to DB for persistence
    try {
      await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/messages`, {
        method: 'POST',
        body: JSON.stringify({ channel_id: meetingChannelId, content: text, type: 'text' })
      });
    } catch (err) {
      console.error('Failed to save message:', err);
    }

    // 2. Emit via socket
    const msgData = {
      meeting_id: meetingId, // Added meeting_id so backend knows which room to broadcast to
      channel_id: meetingChannelId,
      user_id: user.id,
      name: user.name,
      text: text,
      timestamp: new Date().toISOString()
    };

    socketRef.current.emit('send-chat-message', msgData);
    // Removed optimistic update (setMessages) here because the backend broadcasts the message
    // back to EVERYONE in the room, including the sender. This prevents duplicate messages.
  };

  const emitEvent = (event: string, data: any) => {
    socketRef.current?.emit(event, { meeting_id: meetingId, actor_id: user?.id, ...data });
  };

  return {
    socket: socketRef.current,
    messages,
    setMessages,
    participantsInfo,
    setParticipantsInfo,
    remotePresenterId,
    annotationSettings,
    normalizedMessages,
    getParticipantName,
    getParticipantAvatar,
    sendMessage,
    emitEvent,
    meetingChannelId,
    meetingInfo
  };
}
