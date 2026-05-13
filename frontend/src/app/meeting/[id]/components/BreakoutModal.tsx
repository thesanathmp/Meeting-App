"use client";

import { LayoutGrid, Users, ArrowRight, X, Shuffle, XCircle, AlertTriangle } from "lucide-react";
import { useState } from "react";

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
  connectedParticipantCount: number;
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
  maxBreakoutRooms,
  connectedParticipantCount
}: BreakoutModalProps) {
  if (!isOpen) return null;

  const hasActiveRooms = breakoutState.length > 0;
  const totalMembers = breakoutState.reduce((sum, r) => sum + (r.members?.length || 0), 0);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-white/10 rounded-2xl sm:rounded-3xl w-full max-w-md shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="p-6 sm:p-8 pb-0">
          <button onClick={onClose} className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition-all">
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
              <LayoutGrid className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Breakout Rooms</h2>
              <p className="text-xs text-slate-500">
                {hasActiveRooms 
                  ? `${breakoutState.length} rooms active · ${totalMembers} participants` 
                  : 'Split participants into smaller groups'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5">

          {/* Active Rooms View */}
          {hasActiveRooms && (
            <div className="space-y-2.5 max-h-52 overflow-y-auto custom-scrollbar pr-1">
              {breakoutState.map((room: any, index: number) => (
                <div key={room.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all">
                  <div className="flex justify-between items-center mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-indigo-600/30 flex items-center justify-center">
                        <span className="text-[10px] font-black text-indigo-400">{index + 1}</span>
                      </div>
                      <span className="text-sm font-bold text-white">{room.title}</span>
                    </div>
                    <span className="text-[10px] font-bold bg-white/5 text-slate-400 px-2 py-1 rounded-lg border border-white/5">
                      <Users className="w-3 h-3 inline mr-1 -mt-0.5" />
                      {room.members?.length || 0}
                    </span>
                  </div>
                  {room.members?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {room.members.map((m: any) => (
                        <span key={m.user_id} className="text-[10px] bg-slate-800/80 text-slate-400 px-2 py-1 rounded-lg font-medium">
                          {m.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Create / Re-split Section */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-4">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {hasActiveRooms ? 'Re-distribute' : 'Create Rooms'}
            </p>
            
            {/* Room count selector - simple buttons */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300 font-medium">Number of rooms</span>
              <div className="flex items-center gap-1.5">
                <button 
                  onClick={() => setRoomCount(Math.max(2, roomCount - 1))}
                  className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all flex items-center justify-center font-bold text-sm"
                >
                  −
                </button>
                <span className="w-10 text-center text-lg font-black text-indigo-400">{roomCount}</span>
                <button 
                  onClick={() => setRoomCount(Math.min(maxBreakoutRooms, connectedParticipantCount, roomCount + 1))}
                  disabled={roomCount >= Math.min(maxBreakoutRooms, connectedParticipantCount)}
                  className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center font-bold text-sm"
                >
                  +
                </button>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 text-center leading-relaxed">
              {connectedParticipantCount} participant{connectedParticipantCount !== 1 ? 's' : ''} in meeting · 
              {hasActiveRooms 
                ? "This will close existing rooms and re-distribute everyone." 
                : "Participants will be randomly assigned to each room."}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            {connectedParticipantCount < 2 && !hasActiveRooms && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <p className="text-[10px] font-medium text-amber-200/70">
                  You need at least 2 connected participants to start breakout rooms.
                </p>
              </div>
            )}
            
            <div className="flex gap-3">
              <button 
                onClick={onRandomSplit}
                disabled={isBreakoutLoading || (connectedParticipantCount < 2 && !hasActiveRooms)}
                className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 text-sm"
              >
                <Shuffle className="w-4 h-4" />
                {isBreakoutLoading ? 'Processing...' : hasActiveRooms ? 'Re-split' : 'Start Breakout'}
              </button>
              {hasActiveRooms && (
                <button 
                  onClick={onCloseRooms}
                  disabled={isBreakoutLoading}
                  className="py-3.5 px-5 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white rounded-xl font-bold transition-all border border-red-500/20 flex items-center justify-center gap-2 text-sm"
                >
                  <XCircle className="w-4 h-4" />
                  End All
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
