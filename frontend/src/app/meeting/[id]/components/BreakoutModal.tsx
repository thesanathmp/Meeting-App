"use client";

import { LayoutGrid } from "lucide-react";

interface BreakoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  breakoutState: any[];
  roomCount: number;
  setRoomCount: (val: number) => void;
  isBreakoutLoading: boolean;
  onRandomSplit: () => void;
  onCloseRooms: () => void;
  maxBreakoutRooms: number;
}

export default function BreakoutModal({
  isOpen,
  onClose,
  breakoutState,
  roomCount,
  setRoomCount,
  isBreakoutLoading,
  onRandomSplit,
  onCloseRooms,
  maxBreakoutRooms
}: BreakoutModalProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-white/10 rounded-2xl sm:rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative">
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">✕</button>
        
        <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-6">
          <LayoutGrid className="w-8 h-8 text-indigo-400" />
        </div>
        
        <h2 className="text-2xl font-bold text-white mb-2">Breakout Rooms</h2>
        <p className="text-sm text-slate-400 mb-8">Automatically split all participants into smaller sub-rooms for focused discussion.</p>

        {breakoutState.length > 0 && (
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
        )}

        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest">
              <span>{breakoutState.length > 0 ? 'Re-split into Rooms' : 'Number of Rooms'}</span>
              <span className="text-indigo-400">{roomCount} Rooms</span>
            </div>
            <input 
              type="range" 
              min="2" 
              max={maxBreakoutRooms} 
              value={roomCount} 
              onChange={(e) => setRoomCount(Math.min(maxBreakoutRooms, parseInt(e.target.value)))}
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
              onClick={onRandomSplit}
              disabled={isBreakoutLoading}
              className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/20"
            >
              {isBreakoutLoading ? 'Processing...' : breakoutState.length > 0 ? 'Re-split & Restart' : 'Start Breakout Sessions'}
            </button>
            {breakoutState.length > 0 && (
               <button 
               onClick={onCloseRooms}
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
  );
}
