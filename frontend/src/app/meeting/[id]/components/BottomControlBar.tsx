import React from 'react';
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
  isHostOrCoHost
}: BottomControlBarProps) {

  return (
    <>
      <div className="absolute bottom-0 w-full p-4 sm:p-6 flex justify-center z-20 pointer-events-none">
        <div className="flex items-center gap-2 sm:gap-4 bg-white/[0.04] backdrop-blur-3xl border border-white/10 p-2 sm:p-3 rounded-full sm:rounded-[2rem] shadow-[0_0_80px_-15px_rgba(0,0,0,0.5)] pointer-events-auto overflow-x-auto max-w-full no-scrollbar">
          
          <button 
            onClick={() => setIsMicOn(!isMicOn)}
            className={`p-3 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${isMicOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]'}`}
          >
            {isMicOn ? <Mic className="w-4 h-4 sm:w-5 sm:h-5" /> : <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          <button 
            onClick={() => setIsVideoOn(!isVideoOn)}
            className={`p-3 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${isVideoOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]'}`}
          >
            {isVideoOn ? <VideoIcon className="w-4 h-4 sm:w-5 sm:h-5" /> : <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          <div className="w-[1px] h-6 sm:h-8 bg-white/10 mx-1 sm:mx-2 shrink-0" />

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
              setIsScreenSharing(!isScreenSharing);
            }}
            className={`p-3 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${
              user?.role === 'guest' ? 'opacity-30 cursor-not-allowed bg-white/5 text-slate-500' :
              !isFeatureEnabled('screen_share') ? 'opacity-30 cursor-not-allowed bg-white/5 text-slate-500' :
              isScreenSharing ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
            title={user?.role === 'guest' ? 'Screen sharing requires a verified login' : 'Share Screen'}
          >
            <MonitorUp className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          
          <button 
            onClick={() => setIsWhiteboardOpen(true)}
            className={`p-3 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${isWhiteboardOpen ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          >
            <Edit3 className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {isHostOrCoHost && (
            <>
              <button 
                onClick={handleToggleRecording}
                disabled={isRecordingLoading}
                className={`p-3 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 ${
                  isRecording 
                  ? 'bg-red-500 text-white animate-pulse' 
                  : 'bg-white/10 hover:bg-white/20 text-white'
                } disabled:opacity-50`}
                title={isRecording ? 'Stop Recording' : 'Start Recording'}
              >
                {isRecordingLoading ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : <Circle className={`w-4 h-4 sm:w-5 sm:h-5 ${isRecording ? 'fill-white' : ''}`} />}
              </button>

              <button 
                onClick={() => setIsSettingsOpen(true)}
                className="p-3 sm:p-4 rounded-full transition-all flex items-center justify-center shrink-0 bg-white/10 hover:bg-white/20 text-white"
                title="Meeting Settings & Security"
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}

          <button 
            onClick={handleLeave}
            className="px-4 sm:px-6 py-3 sm:py-4 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold transition-all flex items-center justify-center gap-1 sm:gap-2 shadow-[0_0_30px_rgba(239,68,68,0.4)] ml-1 sm:ml-2 shrink-0 text-sm sm:text-base"
          >
            <PhoneOff className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Leave</span>
          </button>

        </div>
      </div>

      <div className="absolute right-4 top-4 sm:right-6 sm:bottom-6 sm:top-auto flex sm:flex-row flex-col gap-2 z-30 pointer-events-auto">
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
    </>
  );
}
