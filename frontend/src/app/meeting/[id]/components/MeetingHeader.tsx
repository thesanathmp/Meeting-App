import React from 'react';
import {
  ShieldCheck,
  LayoutGrid,
  UserPlus,
  MoreVertical,
  Circle,
  MonitorUp,
} from 'lucide-react';

interface MeetingHeaderProps {
  currentRoomId: string;
  meetingId: string;
  isRecording: boolean;
  isHost: boolean;
  isCoHost: boolean;
  setIsBreakoutModalOpen: (val: boolean) => void;
}

export default function MeetingHeader({
  currentRoomId,
  meetingId,
  isRecording,
  isHost,
  isCoHost,
  setIsBreakoutModalOpen,
}: MeetingHeaderProps) {
  const handleCopyLink = () => {
    const link = `${window.location.origin}/meeting/${meetingId}`;
    navigator.clipboard.writeText(link);
    // toast is handled by parent
  };

  return (
    <header className="absolute top-0 w-full p-3 sm:p-6 flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center backdrop-blur-md">
          <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
        </div>
        <div>
          <h1 className="text-sm sm:text-base text-white font-bold tracking-tight drop-shadow-md">
            {currentRoomId === meetingId ? 'Active Meeting' : 'Breakout Room'}
          </h1>
          <div className="flex items-center gap-2">
            <p className="text-[9px] sm:text-xs font-mono text-blue-400/80 drop-shadow-sm hidden sm:block">
              {currentRoomId === meetingId ? meetingId : 'Sub-Room Active'}
            </p>
            {isRecording && (
              <div className="flex items-center gap-1 bg-red-500/20 px-1.5 py-0.5 rounded border border-red-500/30 animate-pulse">
                <Circle className="w-2 h-2 fill-red-500 text-red-500" />
                <span className="text-[9px] font-black text-red-500 uppercase tracking-tighter">REC</span>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
        {(isHost || isCoHost) && (
          <button 
            onClick={() => setIsBreakoutModalOpen(true)}
            className="px-2 sm:px-4 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 backdrop-blur-2xl border border-white/10 text-white transition-all text-xs sm:text-sm"
          >
            <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="font-bold hidden sm:inline">Breakouts</span>
          </button>
        )}
        <button 
          onClick={handleCopyLink}
          className="px-2 sm:px-4 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 backdrop-blur-2xl border border-white/10 text-white transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] text-xs sm:text-sm"
        >
          <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="font-bold hidden sm:inline">Invite</span>
        </button>
        <button className="p-2 sm:p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] backdrop-blur-2xl border border-white/10 text-white transition-all hidden sm:block">
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
