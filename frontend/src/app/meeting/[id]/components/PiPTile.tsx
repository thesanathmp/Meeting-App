"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, GripVertical } from 'lucide-react';

interface PiPTileProps {
  videoTrack: React.ReactNode;
  userName: string;
}

export default function PiPTile({ videoTrack, userName }: PiPTileProps) {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <motion.div 
      drag
      dragMomentum={false}
      className={`absolute right-6 bottom-24 z-50 group/pip ${!isVisible ? 'pointer-events-none' : ''}`}
    >
      <AnimatePresence>
        {isVisible && (
          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="w-[140px] h-[80px] rounded-lg overflow-hidden bg-slate-900 border border-white/20 shadow-2xl relative cursor-grab active:cursor-grabbing"
          >
            <div className="w-full h-full pointer-events-none">
              {videoTrack}
            </div>
            
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/pip:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
               <GripVertical className="w-4 h-4 text-white/50" />
               <button 
                 onClick={(e) => { e.stopPropagation(); setIsVisible(false); }}
                 className="p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                 title="Hide my video"
               >
                 <EyeOff className="w-3 h-3" />
               </button>
            </div>

            <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/50 backdrop-blur-md text-[8px] text-white/70">
              You
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {!isVisible && (
        <button 
          onClick={() => setIsVisible(true)}
          className="pointer-events-auto p-2 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/10 transition-all flex items-center gap-2 text-[10px] font-bold"
        >
          <Eye className="w-3 h-3" />
          Show Video
        </button>
      )}
    </motion.div>
  );
}
