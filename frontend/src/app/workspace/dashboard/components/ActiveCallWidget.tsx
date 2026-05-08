import React, { useEffect, useState } from 'react';
import { PhoneOff, Mic, MicOff } from 'lucide-react';
import AgoraRTC, {
  AgoraRTCProvider,
  useRTCClient,
  useJoin,
  useLocalMicrophoneTrack,
  usePublish,
  useRemoteUsers,
  RemoteUser
} from 'agora-rtc-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { authenticatedFetch } from '@/lib/api';

export default function ActiveCallWidgetWrapper({ activeCall, onEndCall, user }: any) {
  const [client] = useState(() => AgoraRTC.createClient({ codec: 'vp8', mode: 'rtc' }));
  const rtcClient = useRTCClient(client);

  if (!activeCall) return null;

  return (
    <AgoraRTCProvider client={rtcClient}>
      <ActiveCallWidget activeCall={activeCall} onEndCall={onEndCall} user={user} />
    </AgoraRTCProvider>
  );
}

function ActiveCallWidget({ activeCall, onEndCall, user }: any) {
  const { token: authToken } = useAuthStore();
  const [agoraToken, setAgoraToken] = useState<string | null>(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [duration, setDuration] = useState(0);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => setDuration(d => d + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Fetch Token
  useEffect(() => {
    const fetchToken = async () => {
      try {
        if (!authToken) {
          console.error('No auth token available for call');
          onEndCall(0);
          return;
        }
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/calls/token`, {
          method: 'POST',
          body: JSON.stringify({ channel_id: activeCall.agora_channel })
        });
        
        if (!res) {
          onEndCall(0);
          return;
        }
        
        const data = await res.json();
        if (data.success) {
          setAgoraToken(data.data.token);
        } else {
          console.error('Call token fetch failed:', data.message);
          onEndCall(0);
        }
      } catch (err) {
        console.error('Call token API error:', err);
        onEndCall(0);
      }
    };
    fetchToken();
  }, [activeCall.agora_channel]);

  // Agora Hooks
  useJoin({
    appid: process.env.NEXT_PUBLIC_AGORA_APP_ID || '',
    channel: activeCall.agora_channel,
    token: agoraToken,
    uid: user?.id
  }, !!agoraToken);

  const { localMicrophoneTrack } = useLocalMicrophoneTrack(true);
  usePublish([localMicrophoneTrack]);
  const remoteUsers = useRemoteUsers();

  useEffect(() => {
    if (localMicrophoneTrack) {
      localMicrophoneTrack.setMuted(!isMicOn);
    }
  }, [isMicOn, localMicrophoneTrack]);

  return (
    <motion.div 
      drag
      dragMomentum={false}
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-6 right-6 z-50 w-72 bg-slate-900 rounded-3xl p-5 shadow-2xl shadow-blue-900/30 border border-slate-700 flex flex-col gap-4 cursor-grab active:cursor-grabbing"
    >
      {/* Hidden remote users audio tags */}
      {remoteUsers.map(u => (
        <RemoteUser key={u.uid} user={u} className="hidden" playAudio={true} playVideo={false} />
      ))}

      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0 relative">
          {activeCall.peer_avatar ? (
            <img src={activeCall.peer_avatar} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-xl text-slate-400 font-bold">{activeCall.peer_name?.charAt(0)}</span>
          )}
          {remoteUsers.length > 0 && remoteUsers[0].hasAudio && (
            <div className="absolute top-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900 animate-pulse" />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="text-white font-black truncate">{activeCall.peer_name}</h4>
          <p className="text-blue-400 text-sm font-medium tracking-widest">{formatTime(duration)}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 justify-between mt-2">
        <button
          onClick={() => setIsMicOn(!isMicOn)}
          className={`flex-1 py-3 rounded-2xl flex items-center justify-center transition-all ${isMicOn ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-red-500/20 text-red-500'}`}
        >
          {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>
        <button
          onClick={() => onEndCall(duration)}
          className="flex-1 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-500/20 transition-all"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </motion.div>
  );
}
