'use client';

import { authenticatedFetch } from '@/lib/api';


import { useAuthStore } from '@/store/authStore';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useState, useEffect, useRef, useMemo, Suspense } from 'react';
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
import { useMeetingSocket } from '@/hooks/useMeetingSocket';
import { useAgoraRTC } from '@/hooks/useAgoraRTC';
import RemoteScreenView from '@/components/meeting/RemoteScreenView';
import { getFrontendOrigin } from '@/lib/url';

// Extracted Components
import MeetingHeader from './components/MeetingHeader';
import BottomControlBar from './components/BottomControlBar';
import MeetingSidebar from './components/MeetingSidebar';
import InviteModal from './components/InviteModal';
import BreakoutModal from './components/BreakoutModal';
import SecuritySettingsModal from './components/SecuritySettingsModal';
import ParticipantGrid from './components/ParticipantGrid';
import PresentationLayout from './components/PresentationLayout';

export default function MeetingRoomWrapper() {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  if (!isHydrated) return null;

  return (
    <Suspense fallback={
      <div className="flex h-screen bg-[#050505] items-center justify-center flex-col gap-4">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="text-slate-400 text-sm font-mono tracking-widest uppercase">Initializing Room...</p>
      </div>
    }>
      <MeetingRoom />
    </Suspense>
  );
}

function MeetingRoom() {
  const searchParams = useSearchParams();
  const params = useParams();
  const meetingId = (searchParams.get('id') || params?.id) as string;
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



function MeetingContent({ meetingId, user, token, router }: any) {
  const [activeConnection, setActiveConnection] = useState(false);
  const [agoraToken, setAgoraToken] = useState<string | null>(null);
  const [joinError, setJoinError] = useState('');
  
  // Media Controls
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  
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
  const [chatInput, setChatInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [guestLink, setGuestLink] = useState<string | null>(null);
  const [pinnedUid, setPinnedUid] = useState<string | number | null>(null);
  const [presentationMode, setPresentationMode] = useState<'side-strip' | 'floating' | 'fullscreen'>('side-strip');


  // --- Hooks Integration ---
  
  const { 
    socket: socketRef, 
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
  } = useMeetingSocket({
    meetingId,
    user,
    activeConnection,
    onMeetingEnded: (reason) => {
      toast.info(reason || 'Meeting has ended.');
      setTimeout(() => router.push('/workspace/dashboard'), 3000);
    },
    onAudioStatusChanged: (data) => {
      if (data.target_id === user?.id || data.target_id === null) {
        if (data.muted) {
          setIsMicOn(false);
          toast.warning('Host has muted your microphone');
        } else {
          setIsMicOn(true);
          toast.info('Host has requested you to unmute');
        }
      }
    },
    onVideoStatusChanged: (data) => {
      if (data.target_id === user?.id || data.target_id === null) {
        if (data.muted) {
          setIsVideoOn(false);
          toast.warning('Host has disabled your camera');
        } else {
          setIsVideoOn(true);
          toast.info('Host has requested you to turn on your camera');
        }
      }
    },
    onRoleUpdated: (data) => {
      const newRoleName = data.role === 'co_host' ? 'Co-Host' : data.role;
      if (Number(data.user_id) === Number(user?.id)) {
        toast.success(`🎉 You have been promoted to ${newRoleName}!`);
      } else {
        toast.info(`🛡️ ${getParticipantName(data.user_id)} promoted to ${newRoleName}`);
      }
    },
    onFeatureUpdated: (data) => {
      setMeetingFeatures(prev => prev.map(f => 
        f.feature_key === data.featureKey ? { ...f, is_enabled: data.isEnabled } : f
      ));
      if (!data.isEnabled) toast.warning(`🛡️ Host has restricted: ${data.featureKey.replace('_', ' ')}`);
      else toast.info(`🔓 Host has enabled: ${data.featureKey.replace('_', ' ')}`);
    },
    onBreakoutStarted: (data) => {
      const myAssignment = data.assignments.find((a: any) => a.user_id === user?.id);
      if (myAssignment) {
        toast.success(`🔀 Moving you to Breakout Room: ${myAssignment.room_title}`);
        setAgoraToken(null); // Clear token immediately to prevent join with stale token
        setCurrentRoomId(myAssignment.room_id);
      }
      fetchBreakoutState();
    },
    onParticipantMoved: (data) => {
      if (data.user_id === user?.id) {
        if (data.room_id) {
          toast.info('🔀 You have been moved to a breakout room');
          setAgoraToken(null);
          setCurrentRoomId(data.room_id);
        } else {
          toast.info('🏠 Returning to main meeting room');
          setAgoraToken(null);
          setCurrentRoomId(meetingId);
        }
      }
    },
    onBreakoutEnded: () => {
      toast.info('🏠 Breakout rooms have ended. Returning to main meeting room.');
      setAgoraToken(null);
      setCurrentRoomId(meetingId);
    }
  });

  const {
    remoteUsers,
    localMicrophoneTrack,
    localCameraTrack,
    screenTrack,
    isScreenSharing,
    setIsScreenSharing,
    isScreenTrackReady,
    agoraClient
  } = useAgoraRTC({
    appId: process.env.NEXT_PUBLIC_AGORA_APP_ID!,
    channel: currentRoomId,
    token: agoraToken,
    uid: Number(user?.id),
    activeConnection,
    isMicOn,
    isVideoOn
  });

  // Automatically close sidebar when screen sharing starts in side-strip mode
  useEffect(() => {
    if ((isScreenSharing || remotePresenterId) && presentationMode === 'side-strip') {
      setIsSidebarOpen(false);
    }
  }, [isScreenSharing, remotePresenterId, presentationMode]);

  const isHost = participantsInfo.find(p => Number(p.user_id) === Number(user?.id))?.role === 'host';

  // Listen for guest waiting room events
  useEffect(() => {
    if (!socketRef || !isHost) return;

    const handleGuestWaiting = (data: any) => {
      toast(
        <div className="flex flex-col gap-3 w-full">
          <p className="font-semibold text-slate-800 text-sm">
            <span className="font-bold text-indigo-600">{data.name}</span> is waiting in the lobby.
          </p>
          <div className="flex gap-2 w-full mt-1">
            <button
              onClick={() => {
                socketRef.emit('admit-guest', { 
                  meeting_id: meetingId, 
                  host_id: user?.id, 
                  temp_user_id: data.temp_user_id, 
                  waitingToken: data.token 
                });
                toast.dismiss(`guest-${data.temp_user_id}`);
              }}
              className="flex-1 px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all shadow-sm"
            >
              Admit
            </button>
            <button
              onClick={() => {
                socketRef.emit('deny-guest', { 
                  temp_user_id: data.temp_user_id 
                });
                toast.dismiss(`guest-${data.temp_user_id}`);
              }}
              className="flex-1 px-3 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-all"
            >
              Deny
            </button>
          </div>
        </div>,
        {
          id: `guest-${data.temp_user_id}`,
          duration: Infinity,
          position: 'bottom-right',
        }
      );
    };

    socketRef.on('guest-waiting', handleGuestWaiting);
    return () => { socketRef.off('guest-waiting', handleGuestWaiting); };
  }, [socketRef, isHost, meetingId, user?.id]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Broadcast screen share status to other participants
  useEffect(() => {
    if (isScreenTrackReady) {
      emitEvent('start-screen-share', { user_id: user?.id, name: user?.name });
    } else {
      emitEvent('stop-screen-share', { user_id: user?.id });
    }
  }, [isScreenTrackReady]);

  // 0. Fetch secure token from backend before joining
  // When currentRoomId changes (breakout room switch), clear the old token first
  // to prevent useAgoraRTC from trying to join the new channel with the stale token
  const prevRoomIdRef = useRef(currentRoomId);

  useEffect(() => {
    // Only clear token when switching rooms (not on initial mount)
    if (prevRoomIdRef.current !== currentRoomId) {
      setAgoraToken(null);
      prevRoomIdRef.current = currentRoomId;
    }

    const fetchToken = async () => {
      try {
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/join`, {
          method: 'POST',
          body: JSON.stringify({ room_id: currentRoomId })
        });
        if (!res) return;

        const data = await res.json();
        if (data.success) {
          setAgoraToken(data.data.token);
          setActiveConnection(true);
        } else {
          setJoinError(data.message || 'Access denied to this meeting.');
        }
      } catch (err) {
        setJoinError('Could not reach backend to obtain secure token.');
      }
    };
    
    if (meetingId && token && currentRoomId) {
      fetchToken();
    }
  }, [meetingId, token, currentRoomId]);

  const [volumeLevels, setVolumeLevels] = useState<any[]>([]);

  useEffect(() => {
    if (!agoraClient || !activeConnection) return;
    agoraClient.enableAudioVolumeIndicator();
    const onVolumeIndicator = (volumes: any[]) => setVolumeLevels(volumes);
    agoraClient.on('volume-indicator', onVolumeIndicator);
    return () => agoraClient.off('volume-indicator', onVolumeIndicator);
  }, [agoraClient, activeConnection]);

  const getVolumeLevel = (uid: string | number) => {
    const isLocal = Number(uid) === Number(user?.id);
    const vol = volumeLevels.find(v => Number(v.uid) === Number(uid) || (isLocal && v.uid === 0));
    return vol?.level || 0;
  };

  const isSpeaking = (uid: string | number) => getVolumeLevel(uid) > 5;

  // Compute active speaker UID for ParticipantGrid
  const activeSpeakerUid = useMemo(() => {
    if (!volumeLevels.length) return null;
    const loudest = volumeLevels.reduce((prev, curr) => (curr.level > prev.level ? curr : prev), { uid: 0, level: 0 });
    if (loudest.level > 5) {
      // Agora often reports the local user's volume with uid 0
      return loudest.uid === 0 ? Number(user?.id) : loudest.uid;
    }
    return null;
  }, [volumeLevels, user?.id]);

  const presentationParticipants = useMemo(() => {
    const list: any[] = [];
    
    // Local user
    list.push({
      uid: user?.id || 0,
      name: user?.name || 'You',
      avatar: user?.avatar_url,
      hasVideo: isVideoOn,
      hasAudio: isMicOn,
      isLocal: true,
      videoTrack: isVideoOn && localCameraTrack ? (
        <LocalVideoTrack 
          track={localCameraTrack} 
          play={true} 
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          className="w-full h-full object-cover" 
        />
      ) : null
    });

    // Remote users
    remoteUsers.forEach(u => {
      // We still show the presenter in the strip if they have a video track
      const info = participantsInfo.find(p => Number(p.user_id) === Number(u.uid));
      list.push({
        uid: u.uid,
        name: info?.name || `User ${u.uid}`,
        avatar: info?.avatar_url,
        hasVideo: u.hasVideo,
        hasAudio: u.hasAudio,
        videoTrack: <RemoteUser user={u} className="w-full h-full object-cover" />
      });
    });

    return list;
  }, [user, isVideoOn, isMicOn, remoteUsers, participantsInfo, localMicrophoneTrack, localCameraTrack]);

  const handleLeave = async () => {
    try {
      await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/leave`, {
        method: 'POST'
      });
    } catch (e) {
      console.error('Failed to notify leave:', e);
    }
    setActiveConnection(false);
    window.location.href = '/workspace/dashboard';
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
        const link = `${getFrontendOrigin()}/sign-in?guest_token=${data.data.token}`;
        setGuestLink(link);
        setIsInviteModalOpen(true);
        toast.success('Guest link generated!');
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
        // Fetch updated state so rooms + members show in UI
        await fetchBreakoutState();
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
    if (!socketRef) return;
    socketRef.emit('mute-all', { meeting_id: meetingId, actor_id: user?.id, muted: true });
    toast.info('Muting all participants...');
  };

  const handleUnmuteAll = () => {
    if (!socketRef) return;
    socketRef.emit('mute-all', { meeting_id: meetingId, actor_id: user?.id, muted: false });
    toast.info('Requesting all participants to unmute...');
  };

  const handleToggleParticipantAudio = (targetId: number | string, forceMute: boolean) => {
    if (!socketRef) return;
    socketRef.emit('toggle-audio', { meeting_id: meetingId, actor_id: user?.id, target_id: targetId, muted: forceMute });
    toast.info(forceMute ? `Muting participant...` : `Requesting unmute...`);
  };

  const handleToggleParticipantVideo = (targetId: number | string, forceMute: boolean) => {
    if (!socketRef) return;
    socketRef.emit('toggle-video', { meeting_id: meetingId, actor_id: user?.id, target_id: targetId, muted: forceMute });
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
    socketRef?.emit('update-annotation-settings', {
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
        
        if (socketRef) {
          socketRef.emit('feature-updated', { 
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
    if (!chatInput.trim() || !socketRef) return;

    const text = chatInput;
    setChatInput('');
    sendMessage(text);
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
          onOpenInviteModal={() => setIsInviteModalOpen(true)}
        />

        {/* Video Grid — Zoom-style presentation or Google Meet-style grid */}
        {isScreenTrackReady || remotePresenterId ? (
          <PresentationLayout
            screenShareTrack={isScreenTrackReady ? screenTrack : null}
            isLocalSharing={isScreenTrackReady}
            participants={presentationParticipants}
            localUser={presentationParticipants.find(p => p.isLocal)}
            activeSpeakerUid={activeSpeakerUid}
            presenterUid={isScreenTrackReady ? user?.id : remotePresenterId}
            pinnedUid={pinnedUid}
            onPin={setPinnedUid}
            onStripVisibilityChange={(visibleUids) => {
               // Optional: perform additional logic on visibility change
               // e.g., analytics or pre-fetching
            }}
            meetingName={(participantsInfo.find(p => p.role === 'host')?.name || "Team") + " Meeting"}
            remoteUsers={remoteUsers}
          />
        ) : (
          /* ═══════════ ZOOM-STYLE PARTICIPANT GRID ═══════════ */
          <div className="flex-1 pt-12 sm:pt-20 pb-16 sm:pb-20 overflow-hidden">
            <ParticipantGrid
              user={user}
              participantsInfo={participantsInfo}
              remoteUsers={remoteUsers.filter(ru => {
                const info = participantsInfo.find(p => Number(p.user_id) === Number(ru.uid));
                // If we have room info, only show if they are in our current room
                // If they are not in participantsInfo (rare), we show them as a fallback (Agora says they are here)
                if (!info) return true;
                return info.breakout_room_id === currentRoomId || (!info.breakout_room_id && currentRoomId === meetingId);
              })}
              localMicrophoneTrack={localMicrophoneTrack}
              localCameraTrack={localCameraTrack}
              isMicOn={isMicOn}
              isVideoOn={isVideoOn}
              activeSpeakerUid={activeSpeakerUid}
              hostUserId={participantsInfo.find(p => p.role === 'host')?.user_id}
            />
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
          localMicrophoneTrack={localMicrophoneTrack}
          localCameraTrack={localCameraTrack}
          remoteUsers={remoteUsers}
        />

      </main>

      <MeetingSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        participantsInfo={participantsInfo}
        remoteUsers={remoteUsers}
        normalizedMessages={normalizedMessages}
        chatInput={chatInput}
        setChatInput={setChatInput}
        isFeatureEnabled={isFeatureEnabled}
        onSendMessage={handleSendMessage}
        onMuteAll={handleMuteAll}
        onUnmuteAll={handleUnmuteAll}
        onPromote={handlePromote}
        onToggleAudio={handleToggleParticipantAudio}
        onToggleVideo={handleToggleParticipantVideo}
        onMoveParticipant={handleMoveParticipant}
        onAssignLead={handleAssignLead}
        onGenerateGuestLink={handleGenerateGuestLink}
        getParticipantRole={getParticipantRole}
        isParticipantGuest={isParticipantGuest}
        breakoutState={breakoutState}
        meetingId={meetingId}
        currentRoomId={currentRoomId}
        onOpenInviteModal={() => setIsInviteModalOpen(true)}
        messagesEndRef={messagesEndRef}
        isMicOn={isMicOn}
      />

      <InviteModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        meetingLink={`${getFrontendOrigin()}/meeting/${meetingId}`}
        guestLink={guestLink}
        onGenerateGuestLink={handleGenerateGuestLink}
        userEmail={user?.email || ''}
        meetingId={meetingId}
      />

      <BreakoutModal
        isOpen={isBreakoutModalOpen}
        onClose={() => setIsBreakoutModalOpen(false)}
        breakoutState={breakoutState}
        roomCount={roomCount}
        setRoomCount={setRoomCount}
        isBreakoutLoading={isBreakoutLoading}
        onRandomSplit={handleRandomSplit}
        onCloseRooms={handleCloseRooms}
        maxBreakoutRooms={meetingInfo?.plan?.max_breakout_rooms || 10}
        connectedParticipantCount={(() => {
          // Only count users actually connected via Agora (self + remotes), excluding the host
          const connectedUids = new Set([Number(user?.id), ...remoteUsers.map(r => Number(r.uid))]);
          return participantsInfo.filter(p => p.role !== 'host' && connectedUids.has(Number(p.user_id))).length;
        })()}
      />

      <SecuritySettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        meetingFeatures={meetingFeatures}
        isFeaturesLoading={isFeaturesLoading}
        onToggleFeature={handleToggleFeature}
        annotationSettings={annotationSettings}
        onUpdateAnnotationSettings={handleUpdateAnnotationSettings}
        isHost={isHost}
      />

      {isWhiteboardOpen && (
        <Whiteboard 
          socket={socketRef} 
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
