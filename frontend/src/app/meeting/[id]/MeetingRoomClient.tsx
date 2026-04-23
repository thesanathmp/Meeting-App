'use client';

import { authenticatedFetch } from '@/lib/api';


import { useAuthStore } from '@/store/authStore';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect, useRef, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { 
  Mic, MicOff, 
  Video as VideoIcon, VideoOff, 
  MonitorUp, 
  PhoneOff, 
  Users, 
  MessageSquare,
  MoreVertical,
  ShieldCheck,
  LayoutGrid,
  Loader2,
  AlertTriangle,
  UserPlus,
  Circle,
  Edit3,
  Settings,
  Lock,
  Unlock
} from 'lucide-react';
import AgoraRTC, {
  AgoraRTCProvider,
  LocalUser,
  LocalVideoTrack,
  RemoteUser,
  RemoteVideoTrack,
  useJoin,
  useLocalCameraTrack,
  useLocalMicrophoneTrack,
  usePublish,
  useRTCClient,
  useRemoteUsers,
  useRemoteUserTrack,
} from 'agora-rtc-react';
import Whiteboard from '@/components/Whiteboard';

// Extracted Components
import MeetingHeader from './components/MeetingHeader';
import BottomControlBar from './components/BottomControlBar';

export default function MeetingRoomWrapper() {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  if (!isHydrated) return null;

  return <MeetingRoom />;
}

function MeetingRoom() {
  const params = useParams();
  const meetingId = params.id as string;
  const router = useRouter();
  const { user, token } = useAuthStore();
  
  // Agora Client Init
  const client = useRTCClient(AgoraRTC.createClient({ codec: 'vp8', mode: 'rtc' }));

  return (
    <AgoraRTCProvider client={client}>
      <MeetingContent meetingId={meetingId} user={user} token={token} router={router} />
    </AgoraRTCProvider>
  );
}

function RemoteScreenView({ userId, remoteUsers }: { userId: number, remoteUsers: any[] }) {
  const presenter = remoteUsers.find(u => Number(u.uid) === userId);
  const { track } = useRemoteUserTrack(presenter, 'video');

  if (!track) {
    return (
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-slate-500 text-sm font-medium">Connecting to screen share...</p>
      </div>
    );
  }

  return (
    <RemoteVideoTrack
      track={track}
      play={true}
      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
    />
  );
}

function MeetingContent({ meetingId, user, token, router }: any) {
  const [activeConnection, setActiveConnection] = useState(false);
  const [agoraToken, setAgoraToken] = useState<string | null>(null);
  const [participantsInfo, setParticipantsInfo] = useState<any[]>([]);
  const [joinError, setJoinError] = useState('');
  
  // Media Controls
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  
  // UI State
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'participants' | 'chat'>('participants');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(null);
  const [isRecordingLoading, setIsRecordingLoading] = useState(false);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [meetingFeatures, setMeetingFeatures] = useState<any[]>([]);
  const [isFeaturesLoading, setIsFeaturesLoading] = useState(false);
  
  // Breakout Rooms State
  const [currentRoomId, setCurrentRoomId] = useState(meetingId);
  const [isBreakoutModalOpen, setIsBreakoutModalOpen] = useState(false);
  const [isBreakoutLoading, setIsBreakoutLoading] = useState(false);
  const [roomCount, setRoomCount] = useState(2);
  const [breakoutState, setBreakoutState] = useState<any[]>([]);

  // Chat State
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [meetingChannelId, setMeetingChannelId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [annotationSettings, setAnnotationSettings] = useState({ enabled: true, internalOnly: false });

  // Remote screen share tracking
  const [remotePresenterId, setRemotePresenterId] = useState<number | null>(null);

  const isHost = participantsInfo.find(p => Number(p.user_id) === Number(user?.id))?.role === 'host';

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID;

  // Normalize messages from both DB history and real-time socket events
  const normalizedMessages = useMemo(() => {
    return messages.map((m: any) => {
      // If it's a DB message (has sender_id and content)
      if (m.sender_id && m.content) {
        return {
          user_id: m.sender_id,
          name: getParticipantName(m.sender_id),
          text: m.content,
          timestamp: m.created_at
        };
      }
      // If it's a socket message (already normalized)
      return m;
    }).sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [messages, participantsInfo]);
  const socketRef = useRef<Socket | null>(null);

  // 0. Fetch secure token from backend before joining
  useEffect(() => {
    const fetchToken = async () => {
      try {
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/join`, {
          method: 'POST',
        });
        if (!res) return;

        const data = await res.json();
        if (data.success) {
          setAgoraToken(data.data.token);
          setActiveConnection(true);
          
          // Fetch real names to map to Agora UIDs
          authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}`)
          .then(res => res ? res.json() : null)
          .then(mdata => {
             if(mdata?.success && mdata.data?.participants) setParticipantsInfo(mdata.data.participants);
          }).catch(() => {});

          // Fetch Meeting Channel and History
          authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/meeting/${meetingId}`)
          .then(res => res ? res.json() : null)
          .then(cdata => {
            if (cdata?.success && cdata.data?.id) {
              setMeetingChannelId(cdata.data.id);
              // Fetch message history
              authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels/${cdata.data.id}/messages?limit=50`)
              .then(res => res ? res.json() : null)
              .then(hdata => {
                if (hdata?.success && hdata.data) {
                  setMessages(hdata.data); // Store raw messages first
                }
              }).catch(() => {});
            }
          }).catch(() => {});
        } else {
          setJoinError(data.message || 'Access denied to this meeting.');
        }
      } catch (err) {
        setJoinError('Could not reach backend to obtain secure token.');
      }
    };
    
    if (meetingId && token) {
      fetchToken();
    }
  }, [meetingId, token]);

  // 0.1 Socket.io Lifecycle
  useEffect(() => {
    if (!activeConnection || !meetingId || !user?.id || socketRef.current) return;

    // Connect Socket.io
    const socketBaseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace('/api/v1', '');
    const socket = io(socketBaseUrl, {
      reconnectionAttempts: 5,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.emit('join-meeting', { 
      meeting_id: meetingId, 
      user_id: Number(user.id), 
      name: user.name 
    });

    // Socket Events
    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Socket connection error:', err);
    });

    socket.on('user-joined', (p: any) => {
      console.log('👤 User joined:', p);
      toast.success(`${p.name} joined the meeting`);
      // Update participants mapping for names in real-time
      setParticipantsInfo(prev => {
        if (prev.find(item => Number(item.user_id) === Number(p.user_id))) return prev;
        return [...prev, { user_id: Number(p.user_id), name: p.name, role: 'Participant' }];
      });
    });

    socket.on('user-left', (p: any) => {
      toast.info(`${p.name} left the meeting`);
    });

    socket.on('meeting-ended', (data: any) => {
      toast.error(`Meeting Ended: ${data.reason}`);
      setTimeout(() => router.push('/'), 3000);
    });

    socket.on('audio-status-changed', (data: any) => {
      if (data.target_id === user.id || data.target_id === null) {
        if (data.muted) {
          setIsMicOn(false);
          toast.warning('Host has muted your microphone');
        } else {
          setIsMicOn(true);
          toast.info('Host has requested you to unmute');
        }
      }
    });

    socket.on('video-status-changed', (data: any) => {
      if (data.target_id === user.id || data.target_id === null) {
        if (data.muted) {
          setIsVideoOn(false);
          toast.warning('Host has disabled your camera');
        } else {
          setIsVideoOn(true);
          toast.info('Host has requested you to turn on your camera');
        }
      }
    });

    socket.on('role-updated', (data: any) => {
      const { userId, role } = data;
      setParticipantsInfo(prev => prev.map(p => p.user_id === userId ? { ...p, role } : p));
      
      const newRoleName = role === 'co_host' ? 'Co-Host' : role;
      if (userId === user?.id) {
        toast.success(`🎉 You have been promoted to ${newRoleName}!`);
      } else {
        toast.info(`🛡️ ${getParticipantName(userId)} promoted to ${newRoleName}`);
      }
    });

    socket.on('breakout-rooms-started', (data: any) => {
      const myAssignment = data.assignments.find((a: any) => a.userId === user?.id);
      if (myAssignment) {
        toast.success(`🔀 Moving you to Breakout Room: ${myAssignment.roomTitle}`);
        setCurrentRoomId(myAssignment.roomId);
      }
      fetchBreakoutState();
    });

    socket.on('feature-updated', (data: { featureKey: string, isEnabled: boolean }) => {
      setMeetingFeatures(prev => prev.map(f => 
        f.feature_key === data.featureKey ? { ...f, is_enabled: data.isEnabled } : f
      ));
      
      if (!data.isEnabled) {
        toast.warning(`🛡️ Host has restricted: ${data.featureKey.replace('_', ' ')}`);
      } else {
        toast.info(`🔓 Host has enabled: ${data.featureKey.replace('_', ' ')}`);
      }
    });

    socket.on('annotation-settings-updated', (data: any) => {
      setAnnotationSettings(data);
    });

    socket.on('annotation-error', (data: { message: string }) => {
      toast.error(data.message);
    });

    socket.on('plan-limit-warning', (data: { minutesRemaining: number }) => {
      toast.warning(`⚠️ Plan Limit: This meeting will end in ${data.minutesRemaining} minutes.`, {
        duration: 10000,
        position: 'top-center'
      });
    });

    socket.on('meeting-ended', (data: { reason?: string }) => {
      if (data.reason === 'Plan session limit reached.') {
        toast.error('🚫 Plan Limit Reached: The meeting has been terminated because the duration limit for your plan was reached.', {
          duration: 0, // Persistent
          position: 'top-center'
        });
      } else {
        toast.info(data.reason || 'Meeting has ended.');
      }
      setTimeout(() => router.push('/workspace/dashboard'), 3000);
    });

    socket.on('participant-moved', (data: any) => {
      if (data.userId === user?.id) {
        if (data.roomId) {
          toast.info('🔀 You have been moved to a breakout room');
          setCurrentRoomId(data.roomId);
        } else {
          toast.info('🏠 Returning to main meeting room');
          setCurrentRoomId(meetingId);
        }
      }
    });

    socket.on('breakout-rooms-ended', () => {
      toast.info('🏠 Breakout rooms have ended. Returning to main meeting room.');
      setCurrentRoomId(meetingId);
    });

    socket.on('receive-chat-message', (msg: any) => {
      setMessages(prev => [...prev, msg]);
    });

    socket.on('screen-share-started', (data: { user_id: number, name: string }) => {
      setRemotePresenterId(data.user_id);
      toast.info(`${data.name} is presenting their screen`);
    });

    socket.on('screen-share-stopped', (data: { user_id: number }) => {
      setRemotePresenterId(null);
    });

    return () => {
      if (socketRef.current) {
        console.log('🔌 Disconnecting socket...');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [activeConnection, meetingId, user, router]);

  // 1. Join the Channel automatically when component mounts and token is ready
  useJoin(
    { 
      appid: appId!, 
      channel: currentRoomId, 
      token: agoraToken, 
      uid: Number(user?.id) 
    }, 
    activeConnection && !!agoraToken && !!user?.id
  );

  // 2. Setup Local Tracks corresponding to user's hardware
  const { localMicrophoneTrack } = useLocalMicrophoneTrack(isMicOn);
  const { localCameraTrack } = useLocalCameraTrack(isVideoOn);

  // Publish mic + camera tracks (screen track is manually published/unpublished)
  usePublish(
    [localMicrophoneTrack, !isScreenSharing ? localCameraTrack : null].filter(Boolean), 
    activeConnection && !!agoraToken
  );

  // 3. Screen Share - using raw SDK (useLocalScreenTrack requires a separate AgoraRTCScreenShareProvider)
  const screenTrackRef = useRef<any>(null);
  const [isScreenTrackReady, setIsScreenTrackReady] = useState(false);
  const agoraClient = useRTCClient();

  useEffect(() => {
    if (!isScreenSharing) {
      // Stop & cleanup screen track
      if (screenTrackRef.current) {
        agoraClient.unpublish(screenTrackRef.current).catch(() => {});
        screenTrackRef.current.stop();
        screenTrackRef.current.close();
        screenTrackRef.current = null;
      }
      setIsScreenTrackReady(false);
      // Notify others that screen share stopped
      if (socketRef.current) {
        socketRef.current.emit('stop-screen-share', { meeting_id: meetingId, user_id: Number(user?.id) });
      }
      return;
    }

    // Start screen share
    let cancelled = false;
    const startScreenShare = async () => {
      try {
        // Unpublish camera first to avoid dual video tracks
        if (localCameraTrack) {
          await agoraClient.unpublish(localCameraTrack).catch(() => {});
        }

        const track = await AgoraRTC.createScreenVideoTrack(
          { encoderConfig: '1080p_1' },
          'disable'
        );

        if (cancelled) {
          if (Array.isArray(track)) { track[0].stop(); track[0].close(); }
          else { track.stop(); track.close(); }
          return;
        }

        const videoTrack = Array.isArray(track) ? track[0] : track;
        screenTrackRef.current = videoTrack;

        await agoraClient.publish(videoTrack);
        setIsScreenTrackReady(true);

        // Notify others that screen share started
        if (socketRef.current) {
          socketRef.current.emit('start-screen-share', { 
            meeting_id: meetingId, 
            user_id: Number(user?.id), 
            name: user?.name 
          });
        }

        // Listen for browser "Stop Sharing" button
        videoTrack.on('track-ended', () => {
          setIsScreenSharing(false);
          toast.info('Screen share stopped');
        });
      } catch (err: any) {
        if (!cancelled) {
          setIsScreenSharing(false);
          // Only show error if user didn't just cancel the picker
          if (err?.code !== 'PERMISSION_DENIED') {
            toast.error('Screen sharing failed');
          }
        }
      }
    };

    startScreenShare();

    return () => {
      cancelled = true;
    };
  }, [isScreenSharing]);

  // Re-publish camera when screen share stops
  useEffect(() => {
    if (!isScreenSharing && localCameraTrack && activeConnection && agoraToken) {
      agoraClient.publish(localCameraTrack).catch(() => {});
    }
  }, [isScreenSharing, localCameraTrack, activeConnection, agoraToken]);

  // 4. Track all other remote users in the call
  const remoteUsers = useRemoteUsers();
  const [volumeLevels, setVolumeLevels] = useState<any[]>([]);

  useEffect(() => {
    if (!agoraClient || !activeConnection) return;
    
    // Enable volume indicators (interval: 200ms)
    agoraClient.enableAudioVolumeIndicator();
    
    const onVolumeIndicator = (volumes: any[]) => {
      setVolumeLevels(volumes);
    };
    
    agoraClient.on('volume-indicator', onVolumeIndicator);
    return () => {
      agoraClient.off('volume-indicator', onVolumeIndicator);
    };
  }, [agoraClient, activeConnection]);

  const getVolumeLevel = (uid: string | number) => {
    const vol = volumeLevels.find(v => v.uid === Number(uid));
    return vol?.level || 0;
  };

  const isSpeaking = (uid: string | number) => getVolumeLevel(uid) > 5;

  const handleLeave = async () => {
    try {
      // Notify backend we are leaving so it can broadcast to others
      await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/leave`, {
        method: 'POST'
      });
    } catch (e) {
      console.error('Failed to notify leave:', e);
    }
    setActiveConnection(false);
    router.push('/');
  };

  const getParticipantName = (uid: string | number) => {
    const p = participantsInfo.find((p: any) => Number(p.user_id) === Number(uid));
    return p ? p.name : `User ${uid}`;
  };

  const getParticipantRole = (uid: string | number) => {
    const p = participantsInfo.find((p: any) => Number(p.user_id) === Number(uid));
    if (p?.role === 'host') return 'Host';
    if (p?.role === 'co_host') return 'Co-Host';
    return 'Participant';
  };

  const isParticipantGuest = (uid: string | number) => {
    const p = participantsInfo.find((p: any) => Number(p.user_id) === Number(uid));
    return p?.is_guest === true;
  };

  const handlePromote = async (userId: number) => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/promote`, {
        method: 'POST',
        body: JSON.stringify({ user_id: userId })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success('Member promoted successfully');
      } else {
        toast.error(data.message || 'Failed to promote member');
      }
    } catch (err) {
      toast.error('API connection error during promotion');
    }
  };

  const handleGenerateGuestLink = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/guest-link`, {
        method: 'POST',
        body: JSON.stringify({ expires_in_hours: 24 })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success && data.data.token) {
        const link = `${window.location.origin}/sign-in?guest_token=${data.data.token}`;
        navigator.clipboard.writeText(link);
        toast.success('Guest link generated and copied to clipboard! (Valid for 24h)');
      } else {
        toast.error(data.message || 'Failed to generate guest link');
      }
    } catch (err) {
      toast.error('Network error while generating link');
    }
  };

  const handleToggleRecording = async () => {
    if (isRecordingLoading) return;
    setIsRecordingLoading(true);
    try {
      if (!isRecording) {
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/recordings/start`, {
          method: 'POST'
        });
        if (!res) return;
        const data = await res.json();
        if (data.success) {
          setIsRecording(true);
          setRecordingId(data.data.id);
          setRecordingStartTime(Date.now());
          toast.success('Meeting recording started');
        } else {
          toast.error(data.message || 'Failed to start recording');
        }
      } else if (recordingId) {
        const duration = recordingStartTime ? Math.round((Date.now() - recordingStartTime) / 1000) : 0;
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/recordings/${recordingId}/stop`, {
          method: 'PATCH',
          body: JSON.stringify({ 
            duration: duration,
            size: Math.round(duration * 150 * 1024)
          })
        });
        if (!res) return;
        const data = await res.json();
        if (data.success) {
          setIsRecording(false);
          setRecordingId(null);
          setRecordingStartTime(null);
          toast.success(`Recording saved (${Math.floor(duration/60)}m ${duration%60}s)`);
        } else {
          toast.error(data.message || 'Failed to stop recording');
        }
      }
    } catch (err) {
      toast.error('API Error during recording control');
    } finally {
      setIsRecordingLoading(false);
    }
  };

  const handleRandomSplit = async () => {
    setIsBreakoutLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/breakout/random-split`, {
        method: 'POST',
        body: JSON.stringify({ meeting_id: meetingId, room_count: roomCount })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success(`Successfully split into ${roomCount} rooms`);
        setIsBreakoutModalOpen(false);
      } else {
        toast.error(data.message || 'Failed to split rooms');
      }
    } catch (err) {
      toast.error('API Error during breakout split');
    } finally {
      setIsBreakoutLoading(false);
    }
  };

  const fetchBreakoutState = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/breakout/state/${meetingId}`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setBreakoutState(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch breakout state:', err);
    }
  };

  useEffect(() => {
    if (isBreakoutModalOpen) {
      fetchBreakoutState();
    }
  }, [isBreakoutModalOpen]);

  const handleMoveParticipant = async (userId: number, roomId: string | null) => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/breakout/assign`, {
        method: 'POST',
        body: JSON.stringify({ meeting_id: meetingId, user_id: userId, room_id: roomId })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success(roomId ? 'Participant moved to room' : 'Participant moved to main room');
        fetchBreakoutState();
      }
    } catch (err) {
      toast.error('Failed to move participant');
    }
  };

  const handleAssignLead = async (userId: number, roomId: string) => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/breakout/assign-lead`, {
        method: 'POST',
        body: JSON.stringify({ meeting_id: meetingId, user_id: userId, room_id: roomId })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success('Lead assigned successfully');
        fetchBreakoutState();
      } else {
        toast.error(data.message || 'Failed to assign lead');
      }
    } catch (err) {
      toast.error('API Error during lead assignment');
    }
  };

  const handleMuteAll = () => {
    if (!socketRef.current) return;
    socketRef.current.emit('mute-all', { meeting_id: meetingId, actor_id: user?.id, muted: true });
    toast.info('Muting all participants...');
  };

  const handleUnmuteAll = () => {
    if (!socketRef.current) return;
    socketRef.current.emit('mute-all', { meeting_id: meetingId, actor_id: user?.id, muted: false });
    toast.info('Requesting all participants to unmute...');
  };

  const handleToggleParticipantAudio = (targetId: number | string, forceMute: boolean) => {
    if (!socketRef.current) return;
    socketRef.current.emit('toggle-audio', { meeting_id: meetingId, actor_id: user?.id, target_id: targetId, muted: forceMute });
    toast.info(forceMute ? `Muting participant...` : `Requesting unmute...`);
  };

  const handleToggleParticipantVideo = (targetId: number | string, forceMute: boolean) => {
    if (!socketRef.current) return;
    socketRef.current.emit('toggle-video', { meeting_id: meetingId, actor_id: user?.id, target_id: targetId, muted: forceMute });
    toast.info(forceMute ? `Disabling participant video...` : `Requesting video on...`);
  };

  const fetchMeetingFeatures = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/features/meeting/${meetingId}`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setMeetingFeatures(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch features:', err);
    }
  };

  useEffect(() => {
    if (activeConnection) {
      fetchMeetingFeatures();
    }
  }, [activeConnection]);

  const handleUpdateAnnotationSettings = (updates: Partial<{ enabled: boolean, internalOnly: boolean }>) => {
    const newSettings = { ...annotationSettings, ...updates };
    socketRef.current?.emit('update-annotation-settings', {
      meeting_id: meetingId,
      user_id: Number(user?.id),
      ...newSettings
    });
  };

  const handleToggleFeature = async (featureKey: string, isEnabled: boolean) => {
    setIsFeaturesLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/features/meeting/${meetingId}/${featureKey}`, {
        method: 'PATCH',
        body: JSON.stringify({ isEnabled })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setMeetingFeatures(prev => prev.map(f => f.feature_key === featureKey ? { ...f, is_enabled: isEnabled } : f));
        toast.success(`Feature ${featureKey.replace('_', ' ')} updated`);
        
        if (socketRef.current) {
          socketRef.current.emit('feature-updated', { 
            meeting_id: meetingId,
            featureKey, 
            isEnabled 
          });
        }
      }
    } catch (err) {
      toast.error('Failed to update feature');
    } finally {
      setIsFeaturesLoading(false);
    }
  };

  const isFeatureEnabled = (key: string) => {
    const feature = meetingFeatures.find(f => f.feature_key === key);
    // Hosts and Co-hosts ignore restrictions for themselves
    if (getParticipantRole(user?.id) === 'Host' || getParticipantRole(user?.id) === 'Co-Host') return true;
    return feature ? feature.is_enabled : true;
  };


  const handleCloseRooms = async () => {
    setIsBreakoutLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/breakout/close-rooms`, {
        method: 'POST',
        body: JSON.stringify({ meeting_id: meetingId })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success('All breakout rooms closed');
        setIsBreakoutModalOpen(false);
        setBreakoutState([]);
      } else {
        toast.error(data.message || 'Failed to close rooms');
      }
    } catch (err) {
      toast.error('API Error during breakout closure');
    } finally {
      setIsBreakoutLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !socketRef.current) return;

    const text = chatInput;
    setChatInput('');

    // 1. Save to DB for persistence
    if (meetingChannelId) {
      try {
        await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/messages`, {
          method: 'POST',
          body: JSON.stringify({
            channel_id: meetingChannelId,
            content: text,
            type: 'text'
          })
        });
      } catch (err) {
        console.error('Failed to save message to history:', err);
      }
    }

    // 2. Emit via socket for real-time delivery
    socketRef.current.emit('send-chat-message', {
      meeting_id: meetingId,
      user_id: user?.id,
      name: user?.name,
      text: text
    });
  };

  // Render loading or error states before attempting WebRTC mount
  if (joinError) {
    return (
      <div className="flex h-screen bg-[#050505] flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Meeting Unavailable</h1>
        <p className="text-slate-400 max-w-md">{joinError}</p>
        <button onClick={() => router.back()} className="mt-8 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-all">
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (!agoraToken) {
    return (
      <div className="flex h-screen bg-[#050505] items-center justify-center flex-col gap-4">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="text-slate-400 text-sm font-mono tracking-widest uppercase">Authenticating...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#050505] text-slate-300 overflow-hidden font-sans selection:bg-blue-500/30">
      
      {/* Main Video Area */}
      <main className="flex-1 flex flex-col relative w-full overflow-hidden">
        
        <MeetingHeader 
          currentRoomId={currentRoomId}
          meetingId={meetingId}
          isRecording={isRecording}
          isHost={getParticipantRole(user?.id) === 'Host'}
          isCoHost={getParticipantRole(user?.id) === 'Co-Host'}
          setIsBreakoutModalOpen={setIsBreakoutModalOpen}
        />

        {/* Video Grid — Google Meet-style layout */}
        {isScreenTrackReady || remotePresenterId ? (
          /* ═══════════ PRESENTATION MODE ═══════════ */
          <div className="flex-1 relative overflow-hidden">
            
            {/* Screen share fills entire area */}
            <div className="absolute inset-0 bg-black flex items-center justify-center presentation-area">
              <style dangerouslySetInnerHTML={{ __html: `
                .presentation-area video {
                  object-fit: contain !important;
                }
              `}} />
              {isScreenTrackReady ? (
                /* I am the presenter — show my screen track */
                <LocalVideoTrack
                  track={screenTrackRef.current}
                  play={true}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : remotePresenterId ? (
                /* Someone else is presenting — use specialized component for reliable track subscription */
                <RemoteScreenView userId={remotePresenterId} remoteUsers={remoteUsers} />
              ) : null}
            </div>

            {/* "Presenting" badge — top left */}
            <div className="absolute top-16 sm:top-6 left-4 sm:left-6 z-30">
              <div className="flex items-center gap-2 bg-blue-600 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-blue-400/50 shadow-xl">
                <MonitorUp className="w-4 h-4 text-white" />
                <span className="text-xs font-black text-white uppercase tracking-wider">
                  {isScreenTrackReady 
                    ? 'You are presenting' 
                    : `${getParticipantName(remotePresenterId!)} is presenting`
                  }
                </span>
              </div>
            </div>

            {/* Floating participant strip — top right (non-presenting participants) */}
            <div className="absolute top-16 sm:top-6 right-4 sm:right-6 z-30 flex sm:flex-row flex-col gap-2 sm:gap-3 max-h-[50vh] overflow-y-auto no-scrollbar">
              {remoteUsers
                .filter(u => Number(u.uid) !== remotePresenterId) /* exclude the presenter */
                .map((remoteUser) => (
                <div key={remoteUser.uid} className={`relative w-24 h-16 sm:w-40 sm:h-28 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-900 border transition-all duration-300 flex items-center justify-center shrink-0 ${isSpeaking(remoteUser.uid) ? 'border-blue-500 ring-2 ring-blue-500/50 shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'border-white/10 shadow-2xl'}`}>
                  <RemoteUser user={remoteUser} className={`w-full h-full object-cover ${!remoteUser.hasVideo ? 'hidden' : ''}`} />
                  {!remoteUser.hasVideo && (
                    <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center text-sm sm:text-lg font-bold transition-all ${isSpeaking(remoteUser.uid) ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>
                      {getParticipantName(remoteUser.uid).charAt(0)}
                    </div>
                  )}
                  <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 z-20">
                    <div className={`p-1 rounded-full ${remoteUser.hasAudio ? 'bg-black/50 text-white' : 'bg-red-500/80 text-white'}`}>
                      {remoteUser.hasAudio ? <Mic className="w-2.5 h-2.5" /> : <MicOff className="w-2.5 h-2.5" />}
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-black/50 text-white text-[9px] font-medium">
                      {getParticipantName(remoteUser.uid).split(' ')[0]}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Self-view PiP — bottom right */}
            <div className={`absolute bottom-32 sm:bottom-24 right-4 sm:right-6 z-30 w-24 h-32 sm:w-48 sm:h-36 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-900 border-2 transition-all duration-300 shadow-2xl ${isSpeaking(user?.id || 0) ? 'border-blue-500 ring-2 ring-blue-500/50 shadow-[0_0_30px_rgba(37,99,235,0.4)]' : 'border-white/15'}`}>
              <LocalUser
                audioTrack={localMicrophoneTrack}
                videoTrack={localCameraTrack}
                cameraOn={isVideoOn}
                micOn={isMicOn}
                playAudio={false}
                playVideo={true}
                className={`w-full h-full object-cover ${!isVideoOn ? 'hidden' : ''}`}
              />
              {!isVideoOn && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                  <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-xl text-slate-500 font-bold">
                    {user?.name?.charAt(0) || 'Y'}
                  </div>
                </div>
              )}
              <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 z-20">
                <div className={`p-1 rounded-full ${isMicOn ? 'bg-black/50 text-white' : 'bg-red-500/80 text-white'}`}>
                  {isMicOn ? <Mic className="w-2.5 h-2.5" /> : <MicOff className="w-2.5 h-2.5" />}
                </div>
                <span className="px-1.5 py-0.5 rounded bg-black/50 text-white text-[9px] font-medium">You</span>
              </div>
            </div>

          </div>
        ) : (
          /* ═══════════ STANDARD GRID MODE ═══════════ */
          <div className="flex-1 p-4 sm:p-6 pt-20 sm:pt-24 pb-32 sm:pb-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 items-center justify-center overflow-y-auto custom-scrollbar">
            {/* Self */}
            <div className={`relative w-full aspect-video sm:h-full max-h-[30vh] sm:max-h-[70vh] rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border transition-all duration-300 flex items-center justify-center group shadow-2xl ${isSpeaking(user?.id || 0) ? 'border-blue-500 ring-2 sm:ring-4 ring-blue-500/20 shadow-[0_0_30px_rgba(37,99,235,0.3)]' : 'border-white/5'}`}>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none" />
              
              <LocalUser
                audioTrack={localMicrophoneTrack}
                videoTrack={localCameraTrack}
                cameraOn={isVideoOn}
                micOn={isMicOn}
                playAudio={false}
                playVideo={true}
                className={`w-full h-full object-cover rounded-2xl sm:rounded-3xl ${!isVideoOn ? 'hidden' : ''}`}
              />
              
              {!isVideoOn && (
                <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-full bg-slate-800 border-2 sm:border-4 border-slate-700 flex items-center justify-center text-2xl sm:text-4xl text-slate-500 font-bold z-0">
                  {user?.name?.charAt(0) || 'Y'}
                </div>
              )}

              <div className="absolute bottom-3 left-3 sm:bottom-6 sm:left-6 flex items-center gap-2 z-20">
                <div className={`p-1.5 sm:p-2 rounded-full backdrop-blur-xl ${isMicOn ? 'bg-black/40 text-white' : 'bg-red-500/80 text-white'}`}>
                  {isMicOn ? <Mic className="w-3 h-3 sm:w-4 sm:h-4" /> : <MicOff className="w-3 h-3 sm:w-4 sm:h-4" />}
                </div>
                <span className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-black/40 backdrop-blur-xl text-white text-[10px] sm:text-sm font-medium border border-white/10 max-w-[100px] sm:max-w-none truncate">
                  {user?.name || 'You'}
                </span>
              </div>
            </div>

            {/* Remote Users */}
            {remoteUsers.map((remoteUser) => (
              <div key={remoteUser.uid} className={`relative w-full aspect-video sm:h-full max-h-[30vh] sm:max-h-[70vh] rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-800 border transition-all duration-300 flex items-center justify-center group shadow-2xl ${isSpeaking(remoteUser.uid) ? 'border-blue-500 ring-2 sm:ring-4 ring-blue-500/20 shadow-[0_0_30px_rgba(37,99,235,0.3)]' : 'border-white/5'}`}>
                <RemoteUser user={remoteUser} className={`w-full h-full object-cover rounded-2xl sm:rounded-3xl ${!remoteUser.hasVideo ? 'hidden' : ''}`} />
                
                {!remoteUser.hasVideo && (
                  <div className={`w-20 h-20 sm:w-32 sm:h-32 rounded-full border-2 sm:border-4 flex items-center justify-center text-2xl sm:text-4xl font-bold z-0 transition-all ${isSpeaking(remoteUser.uid) ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>
                    {getParticipantName(remoteUser.uid).charAt(0)}
                  </div>
                )}
                <div className="absolute bottom-3 left-3 sm:bottom-6 sm:left-6 flex items-center gap-2 z-20">
                  <div className={`p-1.5 sm:p-2 rounded-full backdrop-blur-xl ${remoteUser.hasAudio ? 'bg-black/40 text-white' : 'bg-red-500/80 text-white'}`}>
                    {remoteUser.hasAudio ? <Mic className="w-3 h-3 sm:w-4 sm:h-4" /> : <MicOff className="w-3 h-3 sm:w-4 sm:h-4" />}
                  </div>
                  <span className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-black/40 backdrop-blur-xl text-white text-[10px] sm:text-sm font-medium border border-white/10 max-w-[100px] sm:max-w-none truncate">
                    {getParticipantName(remoteUser.uid)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <BottomControlBar 
          isMicOn={isMicOn} setIsMicOn={setIsMicOn}
          isVideoOn={isVideoOn} setIsVideoOn={setIsVideoOn}
          isScreenSharing={isScreenSharing} setIsScreenSharing={setIsScreenSharing}
          isWhiteboardOpen={isWhiteboardOpen} setIsWhiteboardOpen={setIsWhiteboardOpen}
          isRecording={isRecording} isRecordingLoading={isRecordingLoading} handleToggleRecording={handleToggleRecording}
          setIsSettingsOpen={setIsSettingsOpen}
          handleLeave={handleLeave}
          isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen}
          activeTab={activeTab} setActiveTab={setActiveTab}
          user={user}
          isFeatureEnabled={isFeatureEnabled}
          isHostOrCoHost={getParticipantRole(user?.id) === 'Host' || getParticipantRole(user?.id) === 'Co-Host'}
        />

      </main>

      {/* Right Sidebar */}
      {isSidebarOpen && (
        <aside className="absolute right-0 h-full w-[100vw] sm:w-80 sm:relative sm:h-auto border-l border-white/10 bg-[#050505]/95 sm:bg-white/[0.02] backdrop-blur-3xl flex flex-col shadow-[-10px_0_40px_rgba(0,0,0,0.3)] z-40 sm:z-30 transition-all">
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h2 className="font-bold text-white tracking-tight">{activeTab === 'participants' ? 'Participants' : 'In-Call Messages'}</h2>
            <div className="flex items-center gap-2">
              {activeTab === 'participants' && getParticipantRole(user?.id) === 'Host' && (
                <div className="flex gap-2">
                  <button 
                    onClick={handleUnmuteAll}
                    className="text-[10px] font-bold text-green-500 hover:text-green-400 bg-green-500/10 px-2 py-1 rounded-lg transition-all border border-green-500/10 hover:bg-green-500 hover:text-white"
                  >
                    Unmute All
                  </button>
                  <button 
                    onClick={handleMuteAll}
                    className="text-[10px] font-bold text-red-500 hover:text-red-400 bg-red-500/10 px-2 py-1 rounded-lg transition-all border border-red-500/10 hover:bg-red-500 hover:text-white"
                  >
                    Mute All
                  </button>
                </div>
              )}
              <button onClick={() => setIsSidebarOpen(false)} className="text-slate-500 hover:text-white">✕</button>
            </div>
          </div>

          <div className="flex-1 p-6 overflow-y-auto">
            {activeTab === 'participants' ? (
              <div className="space-y-4">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold text-white border border-blue-500/30">
                     {user?.name?.charAt(0) || 'Y'}
                   </div>
                   <div className="flex-1">
                     <p className="text-sm font-medium text-white">{user?.name || 'You'} (Self)</p>
                     <p className="text-xs text-blue-400 font-bold">{getParticipantRole(user?.id)}</p>
                   </div>
                   {isMicOn ? <Mic className="w-4 h-4 text-slate-500" /> : <MicOff className="w-4 h-4 text-red-500" />}
                 </div>
                 
                 {remoteUsers.map((rUser) => {
                    const rRole = getParticipantRole(rUser.uid);
                    const isSelfHost = getParticipantRole(user?.id) === 'Host';

                    return (
                      <div key={rUser.uid} className="flex items-center gap-3 group/member">
                        <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold text-slate-400 border border-white/5">
                          {getParticipantName(rUser.uid).charAt(0)}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">{getParticipantName(rUser.uid)}</p>
                          <p className="text-xs text-slate-400">{rRole}</p>
                        </div>
                        
                        <div className="flex items-center gap-2 opacity-0 group-hover/member:opacity-100 transition-opacity">
                          {isSelfHost && breakoutState.length > 0 && (
                            <div className="relative group/rooms">
                              <button className="p-1.5 rounded-lg bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all">
                                <LayoutGrid className="w-3.5 h-3.5" />
                              </button>
                              <div className="absolute right-0 bottom-full mb-2 hidden group-hover/rooms:block bg-slate-900 border border-white/10 rounded-xl shadow-2xl min-w-[120px] overflow-hidden z-50">
                                <button 
                                  onClick={() => handleMoveParticipant(Number(rUser.uid), null)}
                                  className="w-full text-left px-4 py-2 text-[10px] text-slate-400 hover:bg-white/5 hover:text-white"
                                >
                                  Main Room
                                </button>
                                {breakoutState.map((room) => (
                                  <div key={room.id} className="border-t border-white/5">
                                    <button 
                                      onClick={() => handleMoveParticipant(Number(rUser.uid), room.id)}
                                      className="w-full text-left px-4 py-2 text-[10px] text-slate-400 hover:bg-white/5 hover:text-white"
                                    >
                                      Move: {room.title}
                                    </button>
                                    {(rRole === 'Co-Host' || rRole === 'Host') && (
                                      <button 
                                        onClick={() => handleAssignLead(Number(rUser.uid), room.id)}
                                        className="w-full text-left px-4 py-2 text-[9px] text-indigo-400 hover:bg-indigo-600/10 hover:text-indigo-300"
                                      >
                                        Set as Lead
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {isSelfHost && rRole === 'Participant' && !isParticipantGuest(rUser.uid) && (
                            <button 
                              onClick={() => handlePromote(Number(rUser.uid))}
                              title="Make Co-Host"
                              className="p-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white transition-all"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                            </button>
                          )}
                          
                          {/* Admin Controls */}
                          {isSelfHost && (
                            <>
                              <button 
                                onClick={() => handleToggleParticipantAudio(rUser.uid, rUser.hasAudio)}
                                title={rUser.hasAudio ? "Force Mute" : "Request Unmute"}
                                className={`p-1.5 rounded-lg transition-all ${rUser.hasAudio ? 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white' : 'bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white'}`}
                              >
                                {rUser.hasAudio ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                              </button>
                              <button 
                                onClick={() => handleToggleParticipantVideo(rUser.uid, rUser.hasVideo)}
                                title={rUser.hasVideo ? "Force Video Off" : "Request Video On"}
                                className={`p-1.5 rounded-lg transition-all ${rUser.hasVideo ? 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white' : 'bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white'}`}
                              >
                                {rUser.hasVideo ? <VideoOff className="w-3.5 h-3.5" /> : <VideoIcon className="w-3.5 h-3.5" />}
                              </button>
                            </>
                          )}
                          {!isSelfHost && (
                            rUser.hasAudio ? <Mic className="w-4 h-4 text-slate-500" /> : <MicOff className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                 
                  <div className="mt-4 flex flex-col gap-2">
                    <button 
                      onClick={() => {
                        const link = `${window.location.origin}/meeting/${meetingId}`;
                        navigator.clipboard.writeText(link);
                        toast.success('Internal meeting link copied to clipboard!');
                      }}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                    >
                      <UserPlus className="w-4 h-4" />
                      Copy Internal Link
                    </button>

                    {getParticipantRole(user?.id) === 'Host' && (
                      <button 
                        onClick={handleGenerateGuestLink}
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-indigo-500/30 text-indigo-400 hover:text-white hover:bg-indigo-600/20 transition-all text-sm font-medium"
                      >
                        <Lock className="w-4 h-4" />
                        Generate Guest Link
                      </button>
                    )}
                  </div>
              </div>
            ) : (
              <div className="flex flex-col h-[calc(100vh-140px)]">
                <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-30 text-center px-6">
                       <MessageSquare className="w-12 h-12 mb-4" />
                       <p className="text-xs font-bold uppercase tracking-widest">No messages yet</p>
                       <p className="text-[10px] mt-1">Start the conversation!</p>
                    </div>
                  ) : (
                    normalizedMessages.map((msg: any, i: number) => (
                      <div key={i} className={`flex flex-col ${msg.user_id === user?.id ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold text-slate-500">{msg.name}</span>
                          <span className="text-[8px] text-slate-600">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className={`px-4 py-2 rounded-2xl text-sm max-w-[90%] break-words ${msg.user_id === user?.id ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white/5 text-slate-300 rounded-tl-none border border-white/5'}`}>
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>
                
                <form onSubmit={handleSendMessage} className="mt-4 pt-4 border-t border-white/5">
                  <div className="relative">
                    <input 
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      disabled={!isFeatureEnabled('messaging')}
                      placeholder={isFeatureEnabled('messaging') ? "Type a message..." : "Chat is disabled by host"}
                      className={`w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pl-4 pr-12 text-sm text-white focus:border-blue-500 focus:bg-white/[0.05] transition-all outline-none ${!isFeatureEnabled('messaging') ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                    <button 
                      type="submit"
                      disabled={!chatInput.trim() || !isFeatureEnabled('messaging')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-blue-600 text-white disabled:opacity-30 transition-all hover:bg-blue-500"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Breakout Room Modal */}
      {isBreakoutModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl sm:rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setIsBreakoutModalOpen(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">✕</button>
            
            <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-6">
              <LayoutGrid className="w-8 h-8 text-indigo-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">Breakout Rooms</h2>
            <p className="text-sm text-slate-400 mb-8">Automatically split all participants into smaller sub-rooms for focused discussion.</p>

            {breakoutState.length > 0 ? (
               <div className="space-y-4 mb-8 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Active Rooms</p>
                  {breakoutState.map((room: any) => (
                    <div key={room.id} className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-bold text-white">{room.title}</span>
                        <span className="text-[10px] bg-indigo-600/20 text-indigo-400 px-2 py-0.5 rounded-full">{room.members?.length || 0} Members</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {room.members?.map((m: any) => (
                          <div key={m.user_id} className="text-[9px] bg-slate-800 text-slate-400 px-2 py-1 rounded border border-white/5">
                            {m.name}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
               </div>
            ) : null}

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest">
                  <span>{breakoutState.length > 0 ? 'Re-split into Rooms' : 'Number of Rooms'}</span>
                  <span className="text-indigo-400">{roomCount} Rooms</span>
                </div>
                <input 
                  type="range" 
                  min="2" 
                  max="10" 
                  value={roomCount} 
                  onChange={(e) => setRoomCount(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500" 
                />
              </div>

              <div className="p-4 bg-indigo-600/5 border border-indigo-500/10 rounded-2xl">
                 <p className="text-xs text-slate-400 leading-relaxed italic text-center">
                   {breakoutState.length > 0 
                    ? "Starting a new split will close all existing rooms and redistribute everyone." 
                    : "All participants will be randomly distributed and moved automatically."}
                 </p>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={handleRandomSplit}
                  disabled={isBreakoutLoading}
                  className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/20"
                >
                  {isBreakoutLoading ? 'Processing...' : breakoutState.length > 0 ? 'Re-split & Restart' : 'Start Breakout Sessions'}
                </button>
                {breakoutState.length > 0 && (
                   <button 
                   onClick={handleCloseRooms}
                   disabled={isBreakoutLoading}
                   className="flex-1 py-4 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white rounded-2xl font-bold transition-all border border-red-500/20"
                 >
                   End All
                 </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Meeting Settings / Security Modal */}
      {isSettingsOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl sm:rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setIsSettingsOpen(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">✕</button>
            
            <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-6">
              <ShieldCheck className="w-8 h-8 text-indigo-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">Meeting Security</h2>
            <p className="text-sm text-slate-400 mb-8">Manage what participants can do in this session.</p>

            <div className="space-y-4 mb-8">
              {meetingFeatures.map((feature: any) => (
                <div key={feature.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.05] transition-all">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${feature.is_enabled ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                       {feature.feature_key === 'messaging' && <MessageSquare className="w-4 h-4" />}
                       {feature.feature_key === 'screen_share' && <MonitorUp className="w-4 h-4" />}
                       {feature.feature_key === 'recording' && <Circle className="w-4 h-4" />}
                       {feature.feature_key === 'breakout_rooms' && <LayoutGrid className="w-4 h-4" />}
                       {feature.feature_key === 'guest_access' && (feature.is_enabled ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white capitalize">{feature.feature_key.replace('_', ' ')}</p>
                      <p className="text-[10px] text-slate-500">{feature.is_enabled ? 'Enabled for all' : 'Currently restricted'}</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => handleToggleFeature(feature.feature_key, !feature.is_enabled)}
                    disabled={isFeaturesLoading}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${feature.is_enabled ? 'bg-indigo-600' : 'bg-slate-700'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${feature.is_enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              ))}
              
              {/* Annotation Specific Controls (Host Only) */}
              {isHost && (
                <div className="pt-4 border-t border-white/5 space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-indigo-600/5 border border-indigo-500/10 transition-all">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${annotationSettings.enabled ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-500/10 text-slate-400'}`}>
                        <Edit3 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">Enable Annotation</p>
                        <p className="text-[10px] text-slate-500">{annotationSettings.enabled ? 'Anyone can draw' : 'Drawing disabled'}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleUpdateAnnotationSettings({ enabled: !annotationSettings.enabled })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${annotationSettings.enabled ? 'bg-indigo-600' : 'bg-slate-700'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${annotationSettings.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-amber-600/5 border border-amber-500/10 transition-all">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${annotationSettings.internalOnly ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-500/10 text-slate-400'}`}>
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">Internal Only</p>
                        <p className="text-[10px] text-slate-500">{annotationSettings.internalOnly ? 'Restrict to org members' : 'Guests can draw'}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleUpdateAnnotationSettings({ internalOnly: !annotationSettings.internalOnly })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${annotationSettings.internalOnly ? 'bg-amber-600' : 'bg-slate-700'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${annotationSettings.internalOnly ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="w-full py-4 rounded-2xl bg-white/5 text-white font-bold hover:bg-white/10 transition-all border border-white/10"
            >
              Close Settings
            </button>
          </div>
        </div>
      )}

      {isWhiteboardOpen && (
        <Whiteboard 
          socket={socketRef.current} 
          meetingId={meetingId} 
          userId={Number(user?.id)}
          userName={user?.name || 'User'}
          token={token}
          isGuest={user?.role === 'Guest'}
          onClose={() => setIsWhiteboardOpen(false)}
        />
      )}
    </div>
  );
}
