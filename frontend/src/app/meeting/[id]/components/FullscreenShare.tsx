"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Maximize, User, Minimize2 } from 'lucide-react';

interface FullscreenShareProps {
  meetingName: string;
  participantCount: number;
  onExitFullscreen: () => void;
}

export default function FullscreenShare({
  meetingName,
  participantCount,
  onExitFullscreen
}: FullscreenShareProps) {
  const [isTopBarVisible, setIsTopBarVisible] = useState(false);

  return (
    <>
      {/* Invisible trigger area */}
      <div 
        className="absolute top-0 left-0 right-0 h-[60px] z-[60] bg-transparent"
        onMouseEnter={() => setIsTopBarVisible(true)}
      />
      
      <AnimatePresence>
        {isTopBarVisible && (
          <motion.div 
            initial={{ y: -60 }}
            animate={{ y: 0 }}
            exit={{ y: -60 }}
            onMouseLeave={() => setIsTopBarVisible(false)}
            className="absolute top-0 left-0 right-0 h-[48px] bg-black/80 backdrop-blur-lg border-b border-white/5 z-[70] flex items-center justify-between px-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center">
                <Maximize className="w-3.5 h-3.5 text-white" />
              </div>
              <p className="text-sm font-bold text-white truncate max-w-[200px]">{meetingName}</p>
            </div>
            
            <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-black text-slate-300">{participantCount}</span>
            </div>

            <button 
              onClick={onExitFullscreen}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-all text-xs font-bold"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Exit Fullscreen
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
