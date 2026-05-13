"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { meetingService } from "@/services/meetingService";
import { toast } from "sonner";
import { PlusCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ScheduleMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ScheduleMeetingModal({ isOpen, onClose }: ScheduleMeetingModalProps) {
  const router = useRouter();
  const [isScheduleLoading, setIsScheduleLoading] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState('');
  const [createdMeetingId, setCreatedMeetingId] = useState('');
  const [scheduleData, setScheduleData] = useState({
    title: '',
    durationMinutes: 60,
    type: 'instant' as 'instant' | 'scheduled',
    startTime: ''
  });

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsScheduleLoading(true);
    setScheduleMessage('');

    const startObj = scheduleData.type === 'scheduled' && scheduleData.startTime
      ? new Date(scheduleData.startTime)
      : new Date();

    const startTimeStr = startObj.toISOString();
    const endTimeStr = new Date(startObj.getTime() + scheduleData.durationMinutes * 60000).toISOString();

    try {
      const data = await meetingService.createMeeting({
        title: scheduleData.title,
        start_time: startTimeStr,
        end_time: endTimeStr,
        participant_ids: [],
        co_host_ids: []
      });

      if (data.success && data.data?.meeting?.id) {
        setCreatedMeetingId(data.data.meeting.id);
        setScheduleMessage(`✅ Meeting Room Created!`);
      } else {
        setScheduleMessage(`❌ ${data.message || 'Failed to schedule'}`);
      }
    } catch (err) {
      setScheduleMessage('❌ API Connection Error');
    } finally {
      setIsScheduleLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
          />

          {/* Modal Content */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative z-10"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-white mb-2">Create Meeting Room</h2>
            <p className="text-sm text-slate-400 mb-6">Initialize a new video call for your team.</p>

            <form onSubmit={handleScheduleMeeting} className="space-y-4">
              <input
                type="text"
                placeholder="Meeting Title (e.g. Design Sync)"
                required
                value={scheduleData.title}
                onChange={e => setScheduleData({ ...scheduleData, title: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none transition-all"
              />

              <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setScheduleData({ ...scheduleData, type: 'instant' })}
                  className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${scheduleData.type === 'instant' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                >
                  Instant
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleData({ ...scheduleData, type: 'scheduled' })}
                  className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${scheduleData.type === 'scheduled' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                >
                  Schedule
                </button>
              </div>

              {scheduleData.type === 'scheduled' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1 overflow-hidden"
                >
                  <label className="text-xs text-slate-500 font-bold ml-1">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    required={scheduleData.type === 'scheduled'}
                    value={scheduleData.startTime}
                    onChange={e => setScheduleData({ ...scheduleData, startTime: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none [color-scheme:dark]"
                  />
                </motion.div>
              )}

              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold ml-1">Expected Duration (Minutes)</label>
                <input
                  type="number"
                  min="5"
                  required
                  value={scheduleData.durationMinutes}
                  onChange={e => setScheduleData({ ...scheduleData, durationMinutes: parseInt(e.target.value) || 60 })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none"
                />
              </div>

              {scheduleMessage && (
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`text-xs font-mono mt-2 ${createdMeetingId ? 'text-green-400' : 'text-blue-400'}`}
                >
                  {scheduleMessage}
                </motion.p>
              )}

              {createdMeetingId && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-3 mt-4 border border-green-500/30 bg-green-500/10 rounded-lg"
                >
                  <p className="text-xs text-green-400 font-bold mb-1">Meeting Link generated:</p>
                  <code className="text-xs text-slate-300 break-all select-all">{typeof window !== 'undefined' ? window.location.origin : ''}/meeting/{createdMeetingId}</code>
                  <div className="flex gap-2 mt-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => router.push(`/meeting/${createdMeetingId}`)}
                      className="flex-1 bg-green-600 hover:bg-green-500 text-white rounded-lg py-2 text-sm font-bold transition-all"
                    >
                      Join Room Now
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                        navigator.clipboard.writeText(`${origin}/meeting/${createdMeetingId}`);
                        toast.success('Link copied!');
                      }}
                      className="px-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-lg text-sm font-bold transition-all"
                    >
                      Copy
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {!createdMeetingId && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isScheduleLoading}
                  className="w-full py-3 mt-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-sm transition-all disabled:opacity-50"
                >
                  {isScheduleLoading ? 'Generating Link...' : 'Create & Get Link'}
                </motion.button>
              )}
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
