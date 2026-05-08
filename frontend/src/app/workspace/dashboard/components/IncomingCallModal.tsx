import React, { useEffect } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface IncomingCallModalProps {
  incomingCall: any;
  onAccept: () => void;
  onDecline: () => void;
}

export default function IncomingCallModal({ incomingCall, onAccept, onDecline }: IncomingCallModalProps) {
  // Play ringtone
  useEffect(() => {
    if (!incomingCall) return;
    try {
      const audio = new Audio('/Audio-Call.mp3'); 
      audio.loop = true;
      audio.play().catch(e => console.log('Audio play failed:', e));
      return () => {
        audio.pause();
        audio.currentTime = 0;
      };
    } catch (e) { }
  }, [incomingCall]);

  if (!incomingCall) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -50, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: -50, opacity: 0, scale: 0.95 }}
        className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-sm bg-slate-900 rounded-[2rem] p-4 sm:p-6 shadow-2xl shadow-blue-900/20 border border-slate-700 flex flex-col items-center gap-6"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center overflow-hidden z-10 relative">
              {incomingCall.caller_avatar ? (
                <img src={incomingCall.caller_avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl text-slate-400 font-bold">{incomingCall.caller_name?.charAt(0)}</span>
              )}
            </div>
            {/* Ripples */}
            <div className="absolute inset-0 rounded-full border-2 border-blue-500 animate-[ping_2s_ease-out_infinite]" />
            <div className="absolute inset-0 rounded-full border-2 border-blue-500 animate-[ping_2s_ease-out_infinite_0.5s]" />
          </div>

          <div>
            <h3 className="text-xl font-black text-white tracking-tight">{incomingCall.caller_name}</h3>
            <p className="text-slate-400 text-sm font-medium mt-1">Incoming Audio Call...</p>
          </div>
        </div>

        <div className="flex items-center gap-6 w-full justify-center">
          <button
            onClick={onDecline}
            className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-500/20 transition-all hover:scale-105 active:scale-95"
            title="Decline"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
          <button
            onClick={onAccept}
            className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 transition-all hover:scale-105 active:scale-95 animate-bounce"
            title="Accept"
          >
            <Phone className="w-6 h-6 fill-white" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
