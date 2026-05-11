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
import { useMeetingSocket } from '@/hooks/useMeetingSocket';
import { useAgoraRTC } from '@/hooks/useAgoraRTC';

// Extracted Components
import MeetingHeader from './components/MeetingHeader';
import BottomControlBar from './components/BottomControlBar';
import MeetingSidebar from './components/MeetingSidebar';
import BreakoutModal from './components/BreakoutModal';
import SecuritySettingsModal from './components/SecuritySettingsModal';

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
        setCurrentRoomId(myAssignment.room_id);
      }
      fetchBreakoutState();
    },
    onParticipantMoved: (data) => {
      if (data.user_id === user?.id) {
        if (data.room_id) {
          toast.info('🔀 You have been moved to a breakout room');
          setCurrentRoomId(data.room_id);
        } else {
          toast.info('🏠 Returning to main meeting room');
          setCurrentRoomId(meetingId);
        }
      }
    },
    onBreakoutEnded: () => {
      toast.info('🏠 Breakout rooms have ended. Returning to main meeting room.');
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

  const isHost = participantsInfo.find(p => Number(p.user_id) === Number(user?.id))?.role === 'host';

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
  useEffect(() => {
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
    router.push('/workspace/dashboard');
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
                  track={screenTrack}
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
                    <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center overflow-hidden font-bold transition-all ${isSpeaking(remoteUser.uid) ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>
                      {getParticipantAvatar(remoteUser.uid) ? (
                        <img src={getParticipantAvatar(remoteUser.uid)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm sm:text-lg">{getParticipantName(remoteUser.uid).charAt(0)}</span>
                      )}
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
                  <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center overflow-hidden font-bold">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xl text-slate-500">{user?.name?.charAt(0) || 'Y'}</span>
                    )}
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
                <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-full bg-slate-800 border-2 sm:border-4 border-slate-700 flex items-center justify-center overflow-hidden font-bold z-0">
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl sm:text-4xl text-slate-500">{user?.name?.charAt(0) || 'Y'}</span>
                  )}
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
                  <div className={`w-20 h-20 sm:w-32 sm:h-32 rounded-full border-2 sm:border-4 flex items-center justify-center overflow-hidden font-bold z-0 transition-all ${isSpeaking(remoteUser.uid) ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>
                    {getParticipantAvatar(remoteUser.uid) ? (
                      <img src={getParticipantAvatar(remoteUser.uid)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl sm:text-4xl">{getParticipantName(remoteUser.uid).charAt(0)}</span>
                    )}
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
        messagesEndRef={messagesEndRef}
        isMicOn={isMicOn}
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
