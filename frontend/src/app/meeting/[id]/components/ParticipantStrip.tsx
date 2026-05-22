"use client";

import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MicOff, Pin, User } from 'lucide-react';

interface Participant {
  uid: string | number;
  name: string;
  avatar?: string;
  hasVideo: boolean;
  hasAudio: boolean;
  videoTrack?: React.ReactNode;
}

interface ParticipantStripProps {
  participants: Participant[];
  activeSpeakerUid: string | number | null;
  pinnedUid: string | number | null;
  onPin: (uid: string | number | null) => void;
  registerElement: (uid: string | number, el: HTMLElement | null) => void;
  isVisible: (uid: string | number) => boolean;
}

export default function ParticipantStrip({
  participants,
  activeSpeakerUid,
  pinnedUid,
  onPin,
  registerElement,
  isVisible
}: ParticipantStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);

  // Auto-scroll active speaker into view
  useEffect(() => {
    if (activeSpeakerUid && stripRef.current) {
      const activeEl = stripRef.current.querySelector(`[data-uid="${activeSpeakerUid}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    }
  }, [activeSpeakerUid]);

  return (
    <div className="w-full h-full flex flex-row md:flex-col bg-[#1A1A1A] border-t md:border-t-0 md:border-l border-white/10 overflow-hidden">
      <div className="p-2 md:p-3 border-b border-white/5 shrink-0 hidden md:block">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Participants ({participants.length})</p>
      </div>
      
      <div 
        ref={stripRef}
        className="flex-1 overflow-x-auto overflow-y-hidden md:overflow-y-auto md:overflow-x-hidden p-2 md:p-3 flex md:flex-col flex-row gap-2 custom-scrollbar"
      >
        <AnimatePresence initial={false}>
          {participants.map((p) => {
            const isSpeaking = p.uid === activeSpeakerUid;
            const isPinned = p.uid === pinnedUid;
            const shown = isVisible(p.uid);

            return (
              <motion.div 
                key={p.uid}
                layout
                ref={(el) => registerElement(p.uid, el)}
                data-uid={p.uid}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className={`relative group shrink-0 w-[140px] md:w-full aspect-video rounded-lg overflow-hidden bg-slate-900 border transition-all duration-300 ${
                  isSpeaking 
                    ? 'border-[#2D8CFF] ring-2 ring-[#2D8CFF]/50 shadow-[0_0_20px_rgba(45,140,255,0.5)]' 
                    : 'border-white/10'
                }`}
              >
                {/* Video / Avatar - Only render video if "visible" according to our virtualization hook */}
                {p.hasVideo && shown ? (
                  <div className="w-full h-full">
                    {p.videoTrack}
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800">
                    <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center border border-white/5 font-bold text-slate-300">
                      {p.avatar ? (
                        <img src={p.avatar} alt="" className="w-full h-full object-cover rounded-full" />
                      ) : (
                        p.name.charAt(0)
                      )}
                    </div>
                  </div>
                )}

                {/* Labels */}
                <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none">
                  <div className="px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 max-w-[70%]">
                    <p className="text-[10px] font-medium text-white truncate">{p.name}</p>
                  </div>
                  {!p.hasAudio && (
                    <div className="p-1 rounded-full bg-red-500/80 text-white">
                      <MicOff className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>

                {/* Pin Action */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-start justify-end p-1.5">
                  <button 
                    onClick={() => onPin(isPinned ? null : p.uid)}
                    className={`p-1 rounded-md transition-colors ${isPinned ? 'bg-[#2D8CFF] text-white' : 'bg-white/10 hover:bg-[#2D8CFF] text-white'}`}
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {participants.length >= 49 && (
          <div className="p-4 flex flex-col items-center justify-center gap-2 opacity-40">
             <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-white/10">
                <User className="w-4 h-4" />
             </div>
             <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">+{participants.length - 48} others</p>
          </div>
        )}
      </div>
    </div>
  );
}
