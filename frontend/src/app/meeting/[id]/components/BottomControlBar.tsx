import React, { useState, useEffect } from 'react';
import AgoraRTC from 'agora-rtc-react';
import {
  Mic, MicOff,
  Video as VideoIcon, VideoOff,
  MonitorUp,
  PhoneOff,
  Users,
  MessageSquare,
  Edit3,
  Circle,
  Settings,
  Loader2,
  ChevronUp,
  Check,
  Volume2
} from 'lucide-react';
import { toast } from 'sonner';

interface BottomControlBarProps {
  isMicOn: boolean;
  setIsMicOn: (val: boolean) => void;
  isVideoOn: boolean;
  setIsVideoOn: (val: boolean) => void;
  isScreenSharing: boolean;
  setIsScreenSharing: (val: boolean) => void;
  isWhiteboardOpen: boolean;
  setIsWhiteboardOpen: (val: boolean) => void;
  isRecording: boolean;
  isRecordingLoading: boolean;
  handleToggleRecording: () => void;
  setIsSettingsOpen: (val: boolean) => void;
  handleLeave: () => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (val: boolean) => void;
  activeTab: 'participants' | 'chat';
  setActiveTab: (val: 'participants' | 'chat') => void;
  user: any;
  isFeatureEnabled: (key: string) => boolean;
  isHostOrCoHost: boolean;
  localMicrophoneTrack?: any;
  localCameraTrack?: any;
  remoteUsers?: any[];
}

export default function BottomControlBar({
  isMicOn, setIsMicOn,
  isVideoOn, setIsVideoOn,
  isScreenSharing, setIsScreenSharing,
  isWhiteboardOpen, setIsWhiteboardOpen,
  isRecording, isRecordingLoading, handleToggleRecording,
  setIsSettingsOpen,
  handleLeave,
  isSidebarOpen, setIsSidebarOpen,
  activeTab, setActiveTab,
  user,
  isFeatureEnabled,
  isHostOrCoHost,
  localMicrophoneTrack,
  localCameraTrack,
  remoteUsers = []
}: BottomControlBarProps) {

  const [isMicDropdownOpen, setIsMicDropdownOpen] = useState(false);
  const [isCamDropdownOpen, setIsCamDropdownOpen] = useState(false);

  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceInfo[]>([]);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);

  const [activeMicId, setActiveMicId] = useState('');
  const [activeSpeakerId, setActiveSpeakerId] = useState('');
  const [activeCamId, setActiveCamId] = useState('');

  // Close menus when clicking outside (ignores clicks targeting our buttons or menus)
  useEffect(() => {
    const handleCloseAllDropdowns = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('.device-selector-trigger') || target.closest('.device-selector-dropdown')) {
        return;
      }
      setIsMicDropdownOpen(false);
      setIsCamDropdownOpen(false);
    };
    window.addEventListener('click', handleCloseAllDropdowns);
    return () => window.removeEventListener('click', handleCloseAllDropdowns);
  }, []);

  // Fetch device list and active track mappings
  const loadDevices = async () => {
    try {
      const mics = await AgoraRTC.getMicrophones();
      setMicrophones(mics);
      
      const cams = await AgoraRTC.getCameras();
      setCameras(cams);

      const playbacks = await AgoraRTC.getPlaybackDevices();
      setSpeakers(playbacks);

      if (localMicrophoneTrack) {
        const streamTrack = localMicrophoneTrack.getMediaStreamTrack();
        if (streamTrack) {
          setActiveMicId(streamTrack.getSettings().deviceId || '');
        }
      }
      if (localCameraTrack) {
        const streamTrack = localCameraTrack.getMediaStreamTrack();
        if (streamTrack) {
          setActiveCamId(streamTrack.getSettings().deviceId || '');
        }
      }
      const savedSpeakerId = localStorage.getItem('selected_speaker_id');
      if (savedSpeakerId) {
        setActiveSpeakerId(savedSpeakerId);
      }
    } catch (err) {
      console.warn('Failed to enumerate media devices:', err);
    }
  };

  const handleSelectMicrophone = async (deviceId: string) => {
    setActiveMicId(deviceId);
    if (localMicrophoneTrack) {
      try {
        await localMicrophoneTrack.setDevice(deviceId);
        toast.success('Microphone switched successfully');
      } catch (err) {
        toast.error('Failed to switch microphone');
      }
    }
  };

  const handleSelectCamera = async (deviceId: string) => {
    setActiveCamId(deviceId);
    if (localCameraTrack) {
      try {
        await localCameraTrack.setDevice(deviceId);
        toast.success('Camera switched successfully');
      } catch (err) {
        toast.error('Failed to switch camera');
      }
    }
  };

  const handleSelectSpeaker = async (deviceId: string) => {
    setActiveSpeakerId(deviceId);
    localStorage.setItem('selected_speaker_id', deviceId);
    
    let successCount = 0;
    for (const remoteUser of remoteUsers) {
      if (remoteUser.audioTrack) {
        try {
          await remoteUser.audioTrack.setPlaybackDevice(deviceId);
          successCount++;
        } catch (err) {
          console.warn(`Failed to set playback device on user ${remoteUser.uid}:`, err);
        }
      }
    }
    toast.success('Audio output speaker switched');
  };

  return (
    <>
      <div className="absolute bottom-0 w-full p-1.5 sm:p-6 flex justify-center z-20 pointer-events-none">
        <div className="flex items-center gap-1 sm:gap-4 bg-slate-900/60 backdrop-blur-3xl border border-white/10 p-1 sm:p-3 rounded-full sm:rounded-[2.2rem] shadow-[0_15px_50px_rgba(0,0,0,0.6)] pointer-events-auto overflow-visible max-w-[98vw] sm:max-w-[95vw]">
          
          {/* Mic Button & Dropdown Pill-Capsule */}
          <div className="relative flex items-center bg-white/5 border border-white/10 rounded-full shrink-0 shadow-md hover:bg-white/10 hover:border-white/15 transition-all duration-300">
            <button 
              onClick={() => setIsMicOn(!isMicOn)}
              className={`p-2 sm:p-4 rounded-l-full transition-all flex items-center justify-center shrink-0 ${isMicOn ? 'text-white' : 'bg-red-500 hover:bg-red-600 text-white rounded-full shadow-[0_0_20px_rgba(239,68,68,0.3)]'}`}
              title={isMicOn ? 'Mute Mic' : 'Unmute Mic'}
            >
              {isMicOn ? <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" /> : <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsMicDropdownOpen(!isMicDropdownOpen);
                setIsCamDropdownOpen(false);
                if (!isMicDropdownOpen) loadDevices();
              }}
              className="device-selector-trigger p-2 sm:py-4 sm:px-2.5 border-l border-white/10 hover:bg-white/15 transition-all flex items-center justify-center shrink-0 text-white/50 hover:text-white rounded-r-full"
              title="Audio Stream Settings"
            >
              <ChevronUp className={`w-3.5 h-3.5 transform transition-transform duration-300 ${isMicDropdownOpen ? 'rotate-180 text-indigo-400' : ''}`} />
            </button>

            {/* Mic & Speakers Dropdown Overlay */}
            {isMicDropdownOpen && (
              <div className="device-selector-dropdown absolute bottom-20 left-0 bg-gradient-to-b from-[#0a0f1d]/98 to-[#050811]/99 backdrop-blur-3xl border border-white/10 p-5 rounded-[2rem] w-80 shadow-[0_30px_100px_rgba(0,0,0,0.8)] text-left text-xs z-50 text-white space-y-4 border-t-white/20 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 duration-300 pointer-events-auto">
                
                {/* Microphone Selection */}
                <div>
                  <h4 className="text-[10px] uppercase font-black tracking-widest text-indigo-400 mb-3 flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                    </span>
                    Select Microphone
                  </h4>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-2 custom-scrollbar">
                    {microphones.length === 0 ? (
                      <p className="text-slate-500 italic py-2 px-3 bg-white/5 rounded-xl text-center">No microphones found</p>
                    ) : (
                      microphones.map((device) => (
                        <div
                           key={device.deviceId}
                          onClick={() => handleSelectMicrophone(device.deviceId)}
                          className={`group py-2.5 px-3.5 rounded-2xl flex items-center justify-between text-left cursor-pointer transition-all duration-300 ${
                            activeMicId === device.deviceId 
                              ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.1)]' 
                              : 'bg-white/[0.02] border border-transparent hover:border-white/5 hover:bg-white/5 text-slate-300 hover:text-white hover:translate-x-1'
                          }`}
                        >
                          <span className="truncate mr-2 font-medium">{device.label || 'Default Microphone'}</span>
                          {activeMicId === device.deviceId ? (
                            <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-slate-400 transition-colors shrink-0" />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent my-3" />

                {/* Speaker Selection */}
                <div>
                  <h4 className="text-[10px] uppercase font-black tracking-widest text-amber-400 mb-3 flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                    </span>
                    Select Speaker / Headphone
                  </h4>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-2 custom-scrollbar">
                    {speakers.length === 0 ? (
                      <p className="text-slate-500 italic py-2 px-3 bg-white/5 rounded-xl text-center">No playback speakers found</p>
                    ) : (
                      speakers.map((device) => (
                        <div
                          key={device.deviceId}
                          onClick={() => handleSelectSpeaker(device.deviceId)}
                          className={`group py-2.5 px-3.5 rounded-2xl flex items-center justify-between text-left cursor-pointer transition-all duration-300 ${
                            activeSpeakerId === device.deviceId 
                              ? 'bg-amber-600/20 text-amber-200 border border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
                              : 'bg-white/[0.02] border border-transparent hover:border-white/5 hover:bg-white/5 text-slate-300 hover:text-white hover:translate-x-1'
                          }`}
                        >
                          <span className="truncate mr-2 font-medium">{device.label || 'Default Speaker'}</span>
                          {activeSpeakerId === device.deviceId ? (
                            <Check className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-slate-400 transition-colors shrink-0" />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Camera Button & Dropdown Pill-Capsule */}
          <div className="relative flex items-center bg-white/5 border border-white/10 rounded-full shrink-0 shadow-md hover:bg-white/10 hover:border-white/15 transition-all duration-300">
            <button 
              onClick={() => setIsVideoOn(!isVideoOn)}
              className={`p-2 sm:p-4 rounded-l-full transition-all flex items-center justify-center shrink-0 ${isVideoOn ? 'text-white' : 'bg-red-500 hover:bg-red-600 text-white rounded-full shadow-[0_0_20px_rgba(239,68,68,0.3)]'}`}
              title={isVideoOn ? 'Disable Camera' : 'Enable Camera'}
            >
              {isVideoOn ? <VideoIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" /> : <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsCamDropdownOpen(!isCamDropdownOpen);
                setIsMicDropdownOpen(false);
                if (!isCamDropdownOpen) loadDevices();
              }}
              className="device-selector-trigger p-2 sm:py-4 sm:px-2.5 border-l border-white/10 hover:bg-white/15 transition-all flex items-center justify-center shrink-0 text-white/50 hover:text-white rounded-r-full"
              title="Camera Settings"
            >
              <ChevronUp className={`w-3.5 h-3.5 transform transition-transform duration-300 ${isCamDropdownOpen ? 'rotate-180 text-emerald-400' : ''}`} />
            </button>

            {/* Camera Dropdown Overlay */}
            {isCamDropdownOpen && (
              <div className="device-selector-dropdown absolute bottom-20 left-0 bg-gradient-to-b from-[#0a0f1d]/98 to-[#050811]/99 backdrop-blur-3xl border border-white/10 p-5 rounded-[2rem] w-80 shadow-[0_30px_100px_rgba(0,0,0,0.8)] text-left text-xs z-50 text-white space-y-4 border-t-white/20 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 duration-300 pointer-events-auto">
                
                <div>
                  <h4 className="text-[10px] uppercase font-black tracking-widest text-emerald-400 mb-3 flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Select Camera
                  </h4>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-2 custom-scrollbar">
                    {cameras.length === 0 ? (
                      <p className="text-slate-500 italic py-2 px-3 bg-white/5 rounded-xl text-center">No cameras found</p>
                    ) : (
                      cameras.map((device) => (
                        <div
                          key={device.deviceId}
                          onClick={() => handleSelectCamera(device.deviceId)}
                          className={`group py-2.5 px-3.5 rounded-2xl flex items-center justify-between text-left cursor-pointer transition-all duration-300 ${
                            activeCamId === device.deviceId 
                              ? 'bg-emerald-600/20 text-emerald-200 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
                              : 'bg-white/[0.02] border border-transparent hover:border-white/5 hover:bg-white/5 text-slate-300 hover:text-white hover:translate-x-1'
                          }`}
                        >
                          <span className="truncate mr-2 font-medium">{device.label || 'Default Camera'}</span>
                          {activeCamId === device.deviceId ? (
                            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-slate-400 transition-colors shrink-0" />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}
          </div>

          <div className="w-[1px] h-6 sm:h-8 bg-white/10 mx-0.5 sm:mx-2 shrink-0" />

          <button 
            onClick={() => {
              if (user?.role === 'guest') {
                toast.error('Screen sharing requires a verified login.');
                return;
              }
              if (!isFeatureEnabled('screen_share')) {
                toast.error('Screen sharing is disabled by the host');
                return;
              }
              if (typeof navigator !== 'undefined' && (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia)) {
                toast.error('Screen sharing is not supported in the mobile app environment. Please use a desktop browser.');
                return;
              }
              setIsScreenSharing(!isScreenSharing);
            }}
            className={`p-2 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${
              user?.role === 'guest' ? 'opacity-30 cursor-not-allowed bg-white/5 text-slate-500' :
              !isFeatureEnabled('screen_share') ? 'opacity-30 cursor-not-allowed bg-white/5 text-slate-500' :
              isScreenSharing ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' : 'bg-white/5 border border-white/10 hover:bg-white/10 text-white'
            }`}
            title={user?.role === 'guest' ? 'Screen sharing requires a verified login' : 'Share Screen'}
          >
            <MonitorUp className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />
          </button>
          
          <button 
            onClick={() => setIsWhiteboardOpen(true)}
            className={`p-2 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${isWhiteboardOpen ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' : 'bg-white/5 border border-white/10 hover:bg-white/10 text-white'}`}
          >
            <Edit3 className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />
          </button>

          {isHostOrCoHost && (
            <>
              <button 
                onClick={handleToggleRecording}
                disabled={isRecordingLoading}
                className={`p-2 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${
                  isRecording 
                  ? 'bg-red-500 text-white animate-pulse' 
                  : 'bg-white/5 border border-white/10 hover:bg-white/10 text-white'
                } disabled:opacity-50`}
                title={isRecording ? 'Stop Recording' : 'Start Recording'}
              >
                {isRecordingLoading ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : <Circle className={`w-4 h-4 sm:w-5 sm:h-5 ${isRecording ? 'fill-white' : ''}`} />}
              </button>

              <button 
                onClick={() => setIsSettingsOpen(true)}
                className="p-2 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 bg-white/5 border border-white/10 hover:bg-white/10 text-white"
                title="Meeting Settings & Security"
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />
              </button>
            </>
          )}

          <button 
            onClick={handleLeave}
            className="px-3 sm:px-6 py-2 sm:py-4 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold transition-all flex items-center justify-center gap-1 sm:gap-2 shadow-[0_0_30px_rgba(239,68,68,0.4)] ml-0.5 sm:ml-2 shrink-0 text-sm sm:text-base"
          >
            <PhoneOff className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Leave</span>
          </button>

        </div>
      </div>

      <div className="absolute right-4 bottom-24 sm:right-6 sm:bottom-6 sm:top-auto flex sm:flex-row flex-col gap-2 z-30 pointer-events-auto">
        <button 
          onClick={() => { setIsSidebarOpen(true); setActiveTab('participants'); }}
          className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all shadow-lg ${isSidebarOpen && activeTab === 'participants' ? 'bg-blue-600 text-white' : 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 text-white hover:bg-white/10'}`}
        >
          <Users className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button 
          onClick={() => { setIsSidebarOpen(true); setActiveTab('chat'); }}
          className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all shadow-lg ${isSidebarOpen && activeTab === 'chat' ? 'bg-blue-600 text-white' : 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 text-white hover:bg-white/10'}`}
        >
          <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Scoped CSS Injector for Premium Custom Scroller */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.12);
          border-radius: 9999px;
          transition: background-color 0.3s ease;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.28);
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.12) transparent;
        }
      `}</style>
    </>
  );
}
