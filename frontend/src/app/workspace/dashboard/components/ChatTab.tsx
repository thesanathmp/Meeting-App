import React, { useState, useRef, useEffect } from 'react';
import { Plus, Hash, MessageSquare, Send, ChevronLeft, User, Clock, Search, Phone } from 'lucide-react';
import { usePresenceStore } from '@/store/presenceStore';
import { useNotificationStore } from '@/store/notificationStore';

interface ChatTabProps {
  channels: any[];
  activeChannel: any;
  setActiveChannel: (ch: any) => void;
  activeDM: any;
  setActiveDM: (dm: any) => void;
  setIsCreateChannelModalOpen: (val: boolean) => void;
  channelMessages: any[];
  user: any;
  members: any[];
  isChatLoading: boolean;
  isMessagesLoading: boolean;
  chatInput: string;
  setChatInput: (val: string) => void;
  handleSendMessage: (e: React.FormEvent) => void;
  onStartAudioCall: (dmUser: any) => void;
}


export default function ChatTab({
  channels,
  activeChannel,
  setActiveChannel,
  activeDM,
  setActiveDM,
  setIsCreateChannelModalOpen,
  channelMessages,
  user,
  members,
  isChatLoading,
  isMessagesLoading,
  chatInput,
  setChatInput,
  handleSendMessage,
  onStartAudioCall
}: ChatTabProps) {
  const [sidebarMode, setSidebarMode] = useState<'channels' | 'dms'>(activeDM ? 'dms' : 'channels');
  const [showMobileSidebar, setShowMobileSidebar] = useState(!activeChannel && !activeDM);
  const [searchQuery, setSearchQuery] = useState('');
  const { statuses, unreadDMs, unreadChannels, clearUnread, clearChannelUnread, setActiveChannelId, setActiveDMId } = usePresenceStore();
  const { notifications, markAsRead, deleteNotification } = useNotificationStore();
  const totalUnreadDMs = Object.values(unreadDMs).reduce((a, b) => a + b, 0);
  const totalUnreadChannels = Object.values(unreadChannels).reduce((a, b) => a + b, 0);

  const filteredChannels = channels.filter(ch => ch.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredMembers = members.filter(m => m.id !== user?.id && m.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);

  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    if (channelMessages.length > 0) {
      if (isFirstLoad.current) {
        scrollToBottom(false);
        isFirstLoad.current = false;
      } else {
        scrollToBottom(true);
      }
    }
  }, [channelMessages]);

  useEffect(() => {
    isFirstLoad.current = true;
  }, [activeChannel?.id, activeDM?.id]);

  useEffect(() => {
    setActiveChannelId(activeChannel?.id || null);
    if (activeChannel?.id) {
       clearChannelUnread(activeChannel.id);
       
       // Mark channel notifications as read (delete to remove from history)
       const unreadChannelNotifs = notifications.filter(n => !n.read_at && n.data?.event_type === 'channel_message' && n.data?.channel_id === activeChannel.id);
       unreadChannelNotifs.forEach(n => deleteNotification(n.id));
    }
    return () => setActiveChannelId(null);
  }, [activeChannel, setActiveChannelId, clearChannelUnread, notifications, deleteNotification]);

  useEffect(() => {
    setActiveDMId(activeDM?.id || null);
    if (activeDM?.id) {
       clearUnread(activeDM.id);
       
       // Mark DM notifications as read (delete to remove from history)
       const unreadDMNotifs = notifications.filter(n => !n.read_at && n.data?.event_type === 'direct_message' && n.data?.sender_id === activeDM.id);
       unreadDMNotifs.forEach(n => deleteNotification(n.id));
    }
    return () => setActiveDMId(null);
  }, [activeDM, setActiveDMId, clearUnread, notifications, deleteNotification]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (activeChannel?.id) {
           clearChannelUnread(activeChannel.id);
           const unreadChannelNotifs = notifications.filter(n => !n.read_at && n.data?.event_type === 'channel_message' && n.data?.channel_id === activeChannel.id);
           unreadChannelNotifs.forEach(n => deleteNotification(n.id));
        }
        if (activeDM?.id) {
           clearUnread(activeDM.id);
           const unreadDMNotifs = notifications.filter(n => !n.read_at && n.data?.event_type === 'direct_message' && n.data?.sender_id === activeDM.id);
           unreadDMNotifs.forEach(n => deleteNotification(n.id));
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [activeChannel, activeDM, clearChannelUnread, clearUnread, notifications, deleteNotification]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-emerald-500';
      case 'offline': return 'bg-slate-300';
      case 'in_meeting': return 'bg-rose-500';
      default: return 'bg-slate-300';
    }
  };

  const formatSeparatorDate = (dateString: string) => {
    const messageDate = new Date(dateString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isSameDay = (d1: Date, d2: Date) =>
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear();

    if (isSameDay(messageDate, today)) {
      return 'Today';
    } else if (isSameDay(messageDate, yesterday)) {
      return 'Yesterday';
    } else {
      return messageDate.toLocaleDateString([], {
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] sm:h-[calc(100vh-180px)] flex bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-slate-200/50">

      {/* 1. Mini Navigation Rail (Desktop Only) */}
      <div className="hidden sm:flex w-20 flex-col items-center py-8 gap-6 bg-slate-900 border-r border-slate-800 flex-shrink-0">
        <button
          onClick={() => setSidebarMode('channels')}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 relative group ${sidebarMode === 'channels' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
            }`}
          title="Channels"
        >
          <div className="relative">
            <Hash className="w-6 h-6" />
            {totalUnreadChannels > 0 && sidebarMode !== 'channels' && (
              <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-slate-900 shadow-lg">
                {totalUnreadChannels > 9 ? '9+' : totalUnreadChannels}
              </div>
            )}
          </div>
          {sidebarMode === 'channels' && <div className="absolute left-0 w-1 h-6 bg-white rounded-r-full" />}
          <div className="absolute left-full ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 whitespace-nowrap">Channels</div>
        </button>

        <button
          onClick={() => setSidebarMode('dms')}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 relative group ${sidebarMode === 'dms' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
            }`}
          title="Direct Messages"
        >
          <div className="relative">
            <MessageSquare className="w-6 h-6" />
            {totalUnreadDMs > 0 && sidebarMode !== 'dms' && (
              <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-slate-900 shadow-lg">
                {totalUnreadDMs > 9 ? '9+' : totalUnreadDMs}
              </div>
            )}
          </div>
          {sidebarMode === 'dms' && <div className="absolute left-0 w-1 h-6 bg-white rounded-r-full" />}
          <div className="absolute left-full ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 whitespace-nowrap">Direct Messages</div>
        </button>

        <div className="mt-auto flex flex-col gap-6">
          <button onClick={() => setIsCreateChannelModalOpen(true)} className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 hover:bg-emerald-500 hover:text-white transition-all duration-300 flex items-center justify-center group relative">
            <Plus className="w-6 h-6" />
            <div className="absolute left-full ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 whitespace-nowrap">Create Channel</div>
          </button>
        </div>
      </div>

      {/* 2. List Sidebar */}
      <div className={`${showMobileSidebar ? 'flex' : 'hidden'} sm:flex w-full sm:w-64 lg:w-72 border-r border-slate-100 flex-col bg-slate-50 flex-shrink-0`}>
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 bg-white/50 backdrop-blur-md flex items-center justify-between">
          <div>
            <h3 className="font-black text-slate-800 text-sm tracking-tight uppercase tracking-[0.1em]">
              {sidebarMode === 'channels' ? 'Channels' : 'DMs'}
            </h3>
            <p className="text-[10px] text-slate-400 font-bold mt-1">
              {sidebarMode === 'channels' ? `${channels.length} Streams` : `${members.length - 1} Members`}
            </p>
          </div>
          {/* Mobile Mode Switcher */}
          <div className="flex sm:hidden bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSidebarMode('channels')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-1.5 ${sidebarMode === 'channels' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
            >
              Streams
              {totalUnreadChannels > 0 && sidebarMode !== 'channels' && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
              )}
            </button>
            <button
              onClick={() => setSidebarMode('dms')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-1.5 ${sidebarMode === 'dms' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}
            >
              DMs
              {totalUnreadDMs > 0 && sidebarMode !== 'dms' && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Search List (Subtle) */}
        <div className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100/50 border border-transparent focus:border-slate-200 rounded-xl py-2 pl-9 pr-4 text-[11px] font-medium outline-none transition-all"
            />
          </div>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {isChatLoading ? (
            <div className="p-2 space-y-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={`chat-skeleton-${i}`} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse flex-shrink-0" />
                  <div className="h-4 w-32 bg-slate-100 rounded-md animate-pulse" />
                </div>
              ))}
            </div>
          ) : sidebarMode === 'channels' ? (
            <>
              {filteredChannels.map((ch) => {
                const isActive = activeChannel?.id === ch.id;
                const unreadCount = unreadChannels[ch.id] || 0;
                return (
                  <button
                    key={ch.id}
                    onClick={() => { setActiveChannel(ch); setActiveDM(null); setShowMobileSidebar(false); clearChannelUnread(ch.id); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition-all duration-300 group ${isActive
                      ? 'bg-white text-indigo-600 shadow-sm border border-slate-100 font-black'
                      : 'text-slate-500 hover:bg-white hover:text-slate-800'
                      }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isActive ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400 group-hover:bg-white group-hover:text-indigo-500'}`}>
                      <Hash className="w-4 h-4" />
                    </div>
                    <span className={`truncate tracking-tight flex-1 text-left ${unreadCount > 0 && !isActive ? 'font-black text-slate-900' : ''}`}>{ch.name}</span>
                    {unreadCount > 0 && !isActive && (
                      <div className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center shadow-lg shadow-indigo-600/20 animate-bounce">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </div>
                    )}
                  </button>
                );
              })}
              {filteredChannels.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">No channels found</p>
                </div>
              )}
            </>
          ) : (
            <>
              {filteredMembers.map((m) => {
                const isActive = activeDM?.id === m.id;
                const status = statuses[m.id] || m.status || 'offline';
                const unreadCount = unreadDMs[m.id] || 0;
                return (
                  <button
                    key={m.id}
                    onClick={() => { setActiveDM(m); setActiveChannel(null); setShowMobileSidebar(false); clearUnread(m.id); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition-all duration-300 group ${isActive
                      ? 'bg-white text-blue-600 shadow-sm border border-slate-100 font-black'
                      : 'text-slate-500 hover:bg-white hover:text-slate-800'
                      }`}
                  >
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-black shadow-sm overflow-hidden ${isActive ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600'}`}>
                        {m.avatar_url ? (
                          <img src={m.avatar_url} alt={m.name} className="w-full h-full object-cover" />
                        ) : (
                          m.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-50 ${getStatusColor(status)}`} />
                    </div>
                    <div className="flex flex-col min-w-0 text-left flex-1">
                      <span className="truncate tracking-tight leading-none">{m.name}</span>
                      <span className="text-[8px] uppercase font-black opacity-40 tracking-widest mt-1">{status}</span>
                    </div>
                    {unreadCount > 0 && !isActive && (
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center shadow-lg shadow-blue-600/20 animate-bounce">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </div>
                    )}
                  </button>
                );
              })}
              {filteredMembers.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">No members found</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 3. Chat Window */}
      <div className={`${!showMobileSidebar ? 'flex' : 'hidden'} sm:flex flex-1 flex-col min-w-0 bg-white`}>
        {(activeChannel || activeDM) ? (
          <>
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-50 flex items-center justify-between bg-white/80 backdrop-blur-xl z-10 shadow-sm">
              <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                <button
                  className="sm:hidden w-10 h-10 flex items-center justify-center rounded-2xl bg-slate-50 text-slate-500 hover:bg-slate-100 transition-colors"
                  onClick={() => setShowMobileSidebar(true)}
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm flex-shrink-0 overflow-hidden ${activeChannel ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'}`}>
                  {activeChannel ? (
                    <Hash className="w-5 h-5" />
                  ) : activeDM?.avatar_url ? (
                    <img src={activeDM.avatar_url} alt={activeDM.name} className="w-full h-full object-cover" />
                  ) : (
                    <MessageSquare className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-center">
                  <h3 className="font-black text-slate-800 text-base sm:text-lg tracking-tight leading-tight truncate">
                    {activeChannel ? activeChannel.name : activeDM?.name}
                  </h3>
                  {activeDM ? (() => {
                    const status = statuses[activeDM.id] || activeDM.status || 'offline';
                    const displayStatus = status.replace('_', ' ').toUpperCase();
                    let dotColor = 'bg-slate-400';
                    let textColor = 'text-slate-400';
                    let pulseAnim = false;

                    if (status === 'online') {
                      dotColor = 'bg-emerald-500 shadow-emerald-500/20';
                      textColor = 'text-emerald-500';
                      pulseAnim = true;
                    } else if (status === 'in_meeting') {
                      dotColor = 'bg-rose-500 shadow-rose-500/20';
                      textColor = 'text-rose-500';
                      pulseAnim = true;
                    }

                    return (
                      <div className="flex items-center gap-1.5 mt-1 animate-in fade-in duration-300">
                        <span className="relative flex h-2.5 w-2.5">
                          {pulseAnim && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" style={{ color: status === 'online' ? '#10b981' : '#f43f5e' }} />
                          )}
                          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}`} />
                        </span>
                        <span className={`text-[10px] font-black tracking-widest leading-none ${textColor}`}>
                          {displayStatus}
                        </span>
                      </div>
                    );
                  })() : activeChannel ? (
                    <p className="text-[10px] text-slate-400 font-bold mt-1 truncate">
                      {activeChannel.description || 'Channel Stream'}
                    </p>
                  ) : null}
                </div>
              </div>
              {activeDM && (
                <button
                  onClick={() => onStartAudioCall(activeDM)}
                  className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center shadow-sm"
                  title="Start Audio Call"
                >
                  <Phone className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6 custom-scrollbar bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px] [background-position:0_0]">
              {channelMessages.map((msg, i) => {
                const isOwn = msg.sender_id === user?.id;
                const senderName = isOwn ? 'You' : (members.find(m => m.id === msg.sender_id)?.name || 'Member');
                const colors = ['text-blue-600', 'text-indigo-600', 'text-purple-600', 'text-pink-600', 'text-emerald-600', 'text-amber-600'];
                const nameColor = isOwn ? 'text-indigo-600' : colors[senderName.charCodeAt(0) % colors.length];

                const msgDate = new Date(msg.created_at).toDateString();
                const prevMsgDate = i > 0 ? new Date(channelMessages[i - 1].created_at).toDateString() : null;
                const showDateSeparator = msgDate !== prevMsgDate;

                return (
                  <React.Fragment key={msg.id || i}>
                    {showDateSeparator && (
                      <div className="flex items-center justify-center my-6 animate-in fade-in duration-300">
                        <div className="flex-1 h-[1px] bg-slate-100" />
                        <div className="px-4 py-1.5 bg-slate-50 border border-slate-200/60 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400 shadow-sm mx-4">
                          {formatSeparatorDate(msg.created_at)}
                        </div>
                        <div className="flex-1 h-[1px] bg-slate-100" />
                      </div>
                    )}

                    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} group animate-in slide-in-from-bottom-2 duration-300`}>
                      <div className={`flex items-center gap-3 mb-2 px-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span className={`text-[10px] font-black uppercase tracking-[0.15em] ${nameColor}`}>
                          {senderName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      {msg.type === 'system' ? (
                        <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100/50 text-xs font-bold shadow-sm">
                          <Phone className="w-4 h-4" />
                          {msg.content}
                        </div>
                      ) : (
                        <div className={`px-4 sm:px-6 py-3 sm:py-4 rounded-[1.5rem] sm:rounded-3xl text-sm max-w-[90%] sm:max-w-[70%] break-words leading-relaxed shadow-sm transition-all group-hover:shadow-md ${isOwn
                          ? 'bg-indigo-600 text-white rounded-tr-md shadow-indigo-600/10 font-medium'
                          : 'bg-white text-slate-800 rounded-tl-md border border-slate-100 font-medium'
                          }`}>
                          {msg.content}
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
              {isMessagesLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {channelMessages.length === 0 && !isMessagesLoading && (
                <div className="h-full flex flex-col items-center justify-center text-center px-10">
                  <div className="w-20 h-20 rounded-[2.5rem] bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-6 shadow-sm">
                    <MessageSquare className="w-9 h-9 text-indigo-400" />
                  </div>
                  <p className="text-xl font-black text-slate-800 tracking-tight">No messages yet</p>
                  <p className="text-sm text-slate-400 mt-2 font-medium">Initiate the first message in <span className={`${activeChannel ? 'text-indigo-600' : 'text-blue-600'} font-black`}>{activeChannel ? `#${activeChannel.name}` : activeDM?.name}</span> to begin collaboration.</p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="px-4 sm:px-6 py-4 sm:py-5 bg-white border-t border-slate-50">
              <div className="relative group">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Send a message to ${activeChannel ? `#${activeChannel.name}` : activeDM?.name}...`}
                  className={`w-full bg-slate-50 border border-slate-200 focus:border-${activeChannel ? 'indigo' : 'blue'}-500/40 rounded-[1.25rem] px-6 py-4 pr-16 text-sm text-slate-800 placeholder:text-slate-400 transition-all focus:ring-1 focus:ring-${activeChannel ? 'indigo' : 'blue'}-500/5 outline-none hover:bg-slate-100/50 font-medium`}
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-[1rem] ${activeChannel ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-blue-600 hover:bg-blue-700'} text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95 disabled:opacity-30 disabled:shadow-none flex items-center justify-center`}
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50">
            <div className="w-24 h-24 rounded-[3rem] bg-white border border-slate-100 flex items-center justify-center mb-8 shadow-xl shadow-slate-200/50 group">
              <MessageSquare className="w-10 h-10 text-slate-200 group-hover:text-indigo-600 transition-colors duration-500" />
            </div>
            <div className="text-center px-10">
              <p className="text-xl font-black text-slate-800 tracking-tight">Transmission Required</p>
              <p className="text-sm text-slate-400 mt-2 font-medium max-w-xs">Select a channel or a team member from the sidebar to begin communicating.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
