'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useNotificationStore } from '@/store/notificationStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Video,
  MessageSquare,
  Users,
  Shield,
  Calendar,
  Film,
  X,
} from 'lucide-react';

function getNotificationIcon(data: Record<string, any>) {
  const type = data?.event_type || '';
  if (type.includes('meeting')) return <Video className="w-4 h-4" />;
  if (type.includes('chat') || type.includes('message') || type.includes('mention')) return <MessageSquare className="w-4 h-4" />;
  if (type.includes('member') || type.includes('user') || type.includes('workspace')) return <Users className="w-4 h-4" />;
  if (type.includes('recording')) return <Film className="w-4 h-4" />;
  if (type.includes('reminder') || type.includes('schedule')) return <Calendar className="w-4 h-4" />;
  if (type.includes('admin') || type.includes('tenant') || type.includes('security')) return <Shield className="w-4 h-4" />;
  return <Bell className="w-4 h-4" />;
}

function getIconColor(data: Record<string, any>) {
  const type = data?.event_type || '';
  if (type.includes('meeting')) return 'bg-indigo-50 text-indigo-600 border-indigo-100';
  if (type.includes('chat') || type.includes('mention')) return 'bg-blue-50 text-blue-600 border-blue-100';
  if (type.includes('member') || type.includes('user')) return 'bg-emerald-50 text-emerald-600 border-emerald-100';
  if (type.includes('recording')) return 'bg-purple-50 text-purple-600 border-purple-100';
  if (type.includes('reminder')) return 'bg-amber-50 text-amber-600 border-amber-100';
  return 'bg-slate-50 text-slate-500 border-slate-100';
}

function timeAgo(dateStr: string) {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

interface NotificationCenterProps {
  onDirectMessageClick?: (senderId: number) => void;
}

export default function NotificationCenter({ onDirectMessageClick }: NotificationCenterProps) {
  const {
    notifications,
    unreadCount,
    isOpen,
    isLoading,
    total,
    page,
    toggleOpen,
    setOpen,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotificationStore();

  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, setOpen]);

  const hasMore = notifications.length < total;

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button */}
      <button
        onClick={toggleOpen}
        className="p-3 rounded-2xl text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all relative group"
        id="notification-bell"
      >
        <motion.div
          animate={unreadCount > 0 ? { rotate: [0, -15, 15, -10, 10, -5, 5, 0] } : { rotate: 0 }}
          transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 3 }}
          className="origin-top inline-block"
        >
          <Bell className="w-5.5 h-5.5" />
        </motion.div>
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-indigo-600 text-white text-[9px] font-black rounded-full border-2 border-white shadow-lg shadow-indigo-600/30"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-14 sm:w-[420px] bg-white border border-slate-200 rounded-[1.5rem] shadow-2xl shadow-slate-900/10 overflow-hidden z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-black text-slate-800 tracking-tight">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="text-[9px] px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 font-black uppercase tracking-widest">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[10px] text-indigo-600 font-black uppercase tracking-widest hover:text-indigo-700 transition-colors flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-indigo-50"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Read all
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Notification List */}
            <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
              {notifications.length === 0 && !isLoading ? (
                <div className="flex flex-col items-center justify-center py-16 px-6">
                  <div className="w-14 h-14 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex items-center justify-center mb-4">
                    <Bell className="w-6 h-6 text-slate-200" />
                  </div>
                  <p className="text-sm font-black text-slate-800 tracking-tight">All caught up!</p>
                  <p className="text-xs text-slate-400 mt-1 font-medium">No notifications to display.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {notifications.map((n) => (
                    <motion.div
                      key={n.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-start gap-3.5 px-6 py-4 group transition-colors cursor-pointer ${
                        !n.read_at ? 'bg-indigo-50/30 hover:bg-indigo-50/50' : 'hover:bg-slate-50'
                      }`}
                      onClick={() => { 
                        if (!n.read_at) markAsRead(n.id); 
                        
                        // Only navigate if it's a joinable meeting event
                        const joinableTypes = ['meeting_started', 'meeting_scheduled'];
                        const eventType = n.data?.event_type;
                        
                        if (n.data?.meeting_id && joinableTypes.includes(eventType)) {
                          router.push(`/meeting?id=${n.data.meeting_id}`);
                          setOpen(false);
                        } else if (eventType === 'direct_message' && n.data?.sender_id) {
                          if (onDirectMessageClick) {
                            onDirectMessageClick(n.data.sender_id);
                            setOpen(false);
                          }
                        }
                      }}
                    >
                      {/* Icon */}
                      <div className={`w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center border ${getIconColor(n.data || {})}`}>
                        {getNotificationIcon(n.data || {})}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm leading-snug ${!n.read_at ? 'font-black text-slate-800' : 'font-bold text-slate-600'}`}>
                            {n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 font-bold whitespace-nowrap flex-shrink-0 mt-0.5">
                            {timeAgo(n.created_at)}
                          </span>
                        </div>
                        {n.body && (
                          <p className="text-xs text-slate-400 font-medium mt-0.5 line-clamp-2">{n.body}</p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5">
                        {!n.read_at && (
                          <button
                            onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-100 transition-all"
                            title="Mark as read"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteNotification(n.id); }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-white border border-transparent hover:border-slate-100 transition-all"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Unread indicator */}
                      {!n.read_at && (
                        <div className="w-2 h-2 bg-indigo-600 rounded-full flex-shrink-0 mt-2 shadow-sm shadow-indigo-600/40" />
                      )}
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Load More */}
              {hasMore && (
                <div className="px-6 py-3 border-t border-slate-50">
                  <button
                    onClick={() => fetchNotifications(page + 1)}
                    disabled={isLoading}
                    className="w-full py-2.5 text-[10px] text-indigo-600 font-black uppercase tracking-widest hover:bg-indigo-50 rounded-xl transition-all disabled:opacity-50"
                  >
                    {isLoading ? 'Loading...' : 'Load More'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
