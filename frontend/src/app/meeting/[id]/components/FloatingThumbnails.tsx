"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { MicOff, Pin } from 'lucide-react';

interface Participant {
  uid: string | number;
  name: string;
  avatar?: string;
  hasVideo: boolean;
  hasAudio: boolean;
  videoTrack?: React.ReactNode;
}

interface FloatingThumbnailsProps {
  participants: Participant[];
  activeSpeakerUid: string | number | null;
  pinnedUid: string | number | null;
  onPin: (uid: string | number | null) => void;
}

export default function FloatingThumbnails({
  participants,
  activeSpeakerUid,
  pinnedUid,
  onPin
}: FloatingThumbnailsProps) {
  return (
    <div className="absolute top-6 right-6 flex flex-col gap-3 pointer-events-auto z-40">
      {participants.slice(0, 4).map((p) => {
        const isSpeaking = p.uid === activeSpeakerUid;
        const isPinned = p.uid === pinnedUid;

        return (
          <motion.div
            key={p.uid}
            drag
            dragMomentum={false}
            dragConstraints={{ left: -1000, right: 0, top: 0, bottom: 1000 }}
            dragElastic={0.1}
            className="cursor-grab active:cursor-grabbing shrink-0"
          >
            <div className={`relative group w-[160px] h-[90px] rounded-lg overflow-hidden bg-slate-900 border transition-all duration-300 ${
              isSpeaking 
                ? 'border-[#2D8CFF] ring-2 ring-[#2D8CFF]/50 shadow-[0_0_20px_rgba(45,140,255,0.5)]' 
                : 'border-white/10 shadow-2xl'
            }`}>
              {p.hasVideo ? (
                <div className="w-full h-full pointer-events-none">
                  {p.videoTrack}
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800">
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center border border-white/5 font-bold text-slate-300">
                    {p.name.charAt(0)}
                  </div>
                </div>
              )}

              {/* Labels */}
              <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between pointer-events-none">
                <div className="px-1.5 py-0.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 max-w-[80%]">
                  <p className="text-[9px] font-medium text-white truncate">{p.name}</p>
                </div>
                {!p.hasAudio && (
                  <div className="p-0.5 rounded-full bg-red-500/80 text-white">
                    <MicOff className="w-2 h-2" />
                  </div>
                )}
              </div>

              {/* Pin Action */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-start justify-end p-1">
                <button 
                  onClick={() => onPin(isPinned ? null : p.uid)}
                  className={`p-1 rounded-md transition-colors ${isPinned ? 'bg-[#2D8CFF] text-white' : 'bg-white/10 hover:bg-[#2D8CFF] text-white'}`}
                >
                  <Pin className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          </motion.div>
        );
      })}
      
      {participants.length > 4 && (
        <div className="w-[160px] h-[30px] rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center justify-center shadow-2xl">
          <p className="text-[10px] font-bold text-slate-300">+{participants.length - 4} others</p>
        </div>
      )}
    </div>
  );
}
