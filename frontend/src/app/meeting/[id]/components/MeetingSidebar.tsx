"use client";

import { Mic, MicOff, Video as VideoIcon, VideoOff, MessageSquare, UserPlus, ShieldCheck, Lock, Copy, MoreHorizontal, ArrowRightLeft, Crown } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { User } from "@/types/user";

interface MeetingSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'participants' | 'chat';
  setActiveTab: (tab: 'participants' | 'chat') => void;
  user: User | null;
  participantsInfo: any[];
  remoteUsers: any[];
  normalizedMessages: any[];
  chatInput: string;
  setChatInput: (val: string) => void;
  isFeatureEnabled: (key: string) => boolean;
  onSendMessage: (e: React.FormEvent) => void;
  onMuteAll: () => void;
  onUnmuteAll: () => void;
  onPromote: (userId: number) => void;
  onToggleAudio: (uid: any, muted: boolean) => void;
  onToggleVideo: (uid: any, muted: boolean) => void;
  onMoveParticipant: (userId: number, roomId: string | null) => void;
  onAssignLead: (userId: number, roomId: string) => void;
  onGenerateGuestLink: () => void;
  getParticipantRole: (uid: any) => string;
  isParticipantGuest: (uid: any) => boolean;
  breakoutState: any[];
  meetingId: string;
  currentRoomId: string;
  onOpenInviteModal: () => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  isMicOn: boolean;
}

export default function MeetingSidebar({
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  user,
  participantsInfo,
  remoteUsers,
  normalizedMessages,
  chatInput,
  setChatInput,
  isFeatureEnabled,
  onSendMessage,
  onMuteAll,
  onUnmuteAll,
  onPromote,
  onToggleAudio,
  onToggleVideo,
  onMoveParticipant,
  onAssignLead,
  onGenerateGuestLink,
  getParticipantRole,
  isParticipantGuest,
  breakoutState,
  meetingId,
  currentRoomId,
  onOpenInviteModal,
  messagesEndRef,
  isMicOn
}: MeetingSidebarProps) {
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);
  
  if (!isOpen) return null;

  const isSelfHost = getParticipantRole(user?.id) === 'Host';
  const hasBreakoutRooms = breakoutState.length > 0;

  return (
    <aside className="absolute right-0 h-full w-[100vw] sm:w-80 sm:relative sm:h-auto border-l border-white/10 bg-[#050505]/95 sm:bg-white/[0.02] backdrop-blur-3xl flex flex-col shadow-[-10px_0_40px_rgba(0,0,0,0.3)] z-40 sm:z-30 transition-all">
      {/* Header */}
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-white tracking-tight">{activeTab === 'participants' ? 'Participants' : 'In-Call Messages'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition-all">✕</button>
        </div>
        
        {/* Tab Switcher */}
        <div className="flex bg-white/[0.03] rounded-xl p-1 border border-white/5">
          <button
            onClick={() => setActiveTab('participants')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'participants' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            People ({remoteUsers.length + 1})
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'chat' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Chat
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {activeTab === 'participants' ? (
          <div className="p-4 space-y-1">
            {/* Host Controls */}
            {isSelfHost && (
              <div className="flex gap-2 mb-3">
                <button 
                  onClick={onUnmuteAll}
                  className="flex-1 text-[10px] font-bold text-green-400 bg-green-500/10 px-3 py-2 rounded-lg transition-all border border-green-500/10 hover:bg-green-500 hover:text-white text-center"
                >
                  Unmute All
                </button>
                <button 
                  onClick={onMuteAll}
                  className="flex-1 text-[10px] font-bold text-red-400 bg-red-500/10 px-3 py-2 rounded-lg transition-all border border-red-500/10 hover:bg-red-500 hover:text-white text-center"
                >
                  Mute All
                </button>
              </div>
            )}

            {/* Self */}
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-blue-500/20">
              <div className="w-9 h-9 rounded-full bg-blue-600/20 flex items-center justify-center text-sm font-bold text-blue-400 border border-blue-500/30 shrink-0 overflow-hidden">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  user?.name?.charAt(0) || 'Y'
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'You'} <span className="text-blue-400">(You)</span></p>
                <p className="text-[10px] text-blue-400/70 font-bold uppercase tracking-wider">{getParticipantRole(user?.id)}</p>
              </div>
              <div className={`p-1.5 rounded-full ${isMicOn ? 'bg-white/5' : 'bg-red-500/20'}`}>
                {isMicOn ? <Mic className="w-3.5 h-3.5 text-slate-400" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
              </div>
            </div>            
            {/* Remote Users */}
            {remoteUsers
              .filter(ru => {
                const info = participantsInfo.find(p => Number(p.user_id) === Number(ru.uid));
                if (!info) return true;
                return info.breakout_room_id === currentRoomId || (!info.breakout_room_id && currentRoomId === meetingId);
              })
              .map((rUser) => {
              const rRole = getParticipantRole(rUser.uid);
              const rInfo = participantsInfo.find((p: any) => Number(p.user_id) === Number(rUser.uid));
              const rName = rInfo?.name || `User ${rUser.uid}`;
              const rAvatar = rInfo?.avatar_url;
              const isExpanded = expandedUserId === Number(rUser.uid);

              return (
                <div key={rUser.uid} className="rounded-xl transition-all">
                  {/* Main Row */}
                  <div 
                    className={`flex items-center gap-3 p-2.5 rounded-xl transition-all cursor-pointer hover:bg-white/[0.03] ${isExpanded ? 'bg-white/[0.03]' : ''}`}
                    onClick={() => isSelfHost ? setExpandedUserId(isExpanded ? null : Number(rUser.uid)) : null}
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold text-slate-400 border border-white/5 shrink-0 overflow-hidden">
                      {rAvatar ? (
                        <img src={rAvatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        rName.charAt(0)
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{rName}</p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{rRole}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className={`p-1 rounded-full ${rUser.hasAudio ? 'bg-white/5' : 'bg-red-500/20'}`}>
                        {rUser.hasAudio ? <Mic className="w-3 h-3 text-slate-400" /> : <MicOff className="w-3 h-3 text-red-400" />}
                      </div>
                      <div className={`p-1 rounded-full ${rUser.hasVideo ? 'bg-white/5' : 'bg-red-500/20'}`}>
                        {rUser.hasVideo ? <VideoIcon className="w-3 h-3 text-slate-400" /> : <VideoOff className="w-3 h-3 text-red-400" />}
                      </div>
                      {isSelfHost && (
                        <MoreHorizontal className={`w-4 h-4 transition-colors ${isExpanded ? 'text-white' : 'text-slate-600'}`} />
                      )}
                    </div>
                  </div>

                  {/* Expanded Actions (Host Only) */}
                  {isSelfHost && isExpanded && (
                    <div className="mx-2.5 mb-2 p-2.5 rounded-lg bg-white/[0.02] border border-white/5 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                      {/* Audio/Video Controls */}
                      <div className="flex gap-2">
                        <button 
                          onClick={() => onToggleAudio(rUser.uid, rUser.hasAudio)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[10px] font-bold transition-all ${
                            rUser.hasAudio 
                              ? 'bg-red-500/10 text-red-400 border border-red-500/10 hover:bg-red-500 hover:text-white' 
                              : 'bg-green-500/10 text-green-400 border border-green-500/10 hover:bg-green-500 hover:text-white'
                          }`}
                        >
                          {rUser.hasAudio ? <><MicOff className="w-3 h-3" /> Mute</> : <><Mic className="w-3 h-3" /> Unmute</>}
                        </button>
                        <button 
                          onClick={() => onToggleVideo(rUser.uid, rUser.hasVideo)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[10px] font-bold transition-all ${
                            rUser.hasVideo 
                              ? 'bg-red-500/10 text-red-400 border border-red-500/10 hover:bg-red-500 hover:text-white' 
                              : 'bg-green-500/10 text-green-400 border border-green-500/10 hover:bg-green-500 hover:text-white'
                          }`}
                        >
                          {rUser.hasVideo ? <><VideoOff className="w-3 h-3" /> Cam Off</> : <><VideoIcon className="w-3 h-3" /> Cam On</>}
                        </button>
                      </div>

                      {/* Promote to Co-Host */}
                      {rRole === 'Participant' && !isParticipantGuest(rUser.uid) && (
                        <button 
                          onClick={() => onPromote(Number(rUser.uid))}
                          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/10 hover:bg-blue-500 hover:text-white transition-all"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Make Co-Host
                        </button>
                      )}

                      {/* Breakout Room Move */}
                      {hasBreakoutRooms && (
                        <div className="space-y-1.5">
                          <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest px-1">Move to Room</p>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => { onMoveParticipant(Number(rUser.uid), null); setExpandedUserId(null); }}
                              className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10 hover:text-white transition-all"
                            >
                              Main Room
                            </button>
                            {breakoutState.map((room) => (
                              <button
                                key={room.id}
                                onClick={() => { onMoveParticipant(Number(rUser.uid), room.id); setExpandedUserId(null); }}
                                className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-indigo-600/10 text-indigo-400 border border-indigo-500/10 hover:bg-indigo-600 hover:text-white transition-all"
                              >
                                {room.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col h-[calc(100vh-140px)]">
            <div className="flex-1 overflow-y-auto space-y-4 px-4 py-4 custom-scrollbar">
              {normalizedMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-30 text-center px-6">
                   <MessageSquare className="w-12 h-12 mb-4" />
                   <p className="text-xs font-bold uppercase tracking-widest">No messages yet</p>
                   <p className="text-[10px] mt-1">Start the conversation!</p>
                </div>
              ) : (
                normalizedMessages.map((msg: any, i: number) => (
                  <div key={i} className={`flex flex-col ${msg.user_id === user?.id ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold text-slate-500">{msg.name}</span>
                      <span className="text-[8px] text-slate-600">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className={`px-4 py-2 rounded-2xl text-sm max-w-[90%] break-words ${msg.user_id === user?.id ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white/5 text-slate-300 rounded-tl-none border border-white/5'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef as any} />
            </div>
            
            <form onSubmit={onSendMessage} className="p-4 border-t border-white/5">
              <div className="relative">
                <input 
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={!isFeatureEnabled('messaging')}
                  placeholder={isFeatureEnabled('messaging') ? "Type a message..." : "Chat is disabled by host"}
                  className={`w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pl-4 pr-12 text-sm text-white focus:border-blue-500 focus:bg-white/[0.05] transition-all outline-none ${!isFeatureEnabled('messaging') ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                <button 
                  type="submit"
                  disabled={!chatInput.trim() || !isFeatureEnabled('messaging')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-blue-600 text-white disabled:opacity-30 transition-all hover:bg-blue-500"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
