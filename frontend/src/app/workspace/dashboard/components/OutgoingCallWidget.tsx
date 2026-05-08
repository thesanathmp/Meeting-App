import React, { useEffect } from 'react';
import { PhoneOff, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface OutgoingCallWidgetProps {
  outgoingCall: any;
  onCancel: () => void;
}

export default function OutgoingCallWidget({ outgoingCall, onCancel }: OutgoingCallWidgetProps) {
  // Auto-cancel after 30 seconds if unanswered
  useEffect(() => {
    if (!outgoingCall) return;
    const timer = setTimeout(() => {
      onCancel();
    }, 30000);
    return () => clearTimeout(timer);
  }, [outgoingCall, onCancel]);

  if (!outgoingCall) return null;

  return (
    <AnimatePresence>
      <motion.div
        drag
        dragMomentum={false}
        initial={{ scale: 0.9, opacity: 0, y: -20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: -20 }}
        className="fixed top-20 right-20 z-[100] w-64 h-64 bg-[#111827] rounded-full shadow-2xl shadow-black/50 border border-slate-800 flex flex-col items-center justify-center p-6 cursor-grab active:cursor-grabbing"
      >
        {/* Optional top right close button (just mapped to onCancel) */}
        <button 
          onClick={onCancel}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center gap-3 w-full">
          {/* Avatar */}
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center overflow-hidden z-10 relative">
              {outgoingCall.recipient_avatar ? (
                <img src={outgoingCall.recipient_avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl text-slate-400 font-bold">{outgoingCall.recipient_name?.charAt(0)}</span>
              )}
            </div>
          </div>

          {/* Text Info */}
          <div className="text-center w-full px-4 mt-2">
            <h3 className="text-base font-black text-white tracking-tight truncate w-full">
              {outgoingCall.recipient_name}
            </h3>
            <p className="text-[#FFB020] text-xs font-bold mt-1">Ringing...</p>
          </div>

          {/* End Call Button */}
          <button
            onClick={onCancel}
            className="w-12 h-12 mt-2 rounded-full bg-[#ef4444] hover:bg-[#dc2626] text-white flex items-center justify-center shadow-lg shadow-red-500/20 transition-all hover:scale-105 active:scale-95"
            title="Cancel Call"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
