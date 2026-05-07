"use client";

import { Mic, MicOff, Video as VideoIcon, VideoOff, MessageSquare, UserPlus, ShieldCheck, LayoutGrid, Lock } from "lucide-react";
import { toast } from "sonner";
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
  messagesEndRef,
  isMicOn
}: MeetingSidebarProps) {
  if (!isOpen) return null;

  const isSelfHost = getParticipantRole(user?.id) === 'Host';

  return (
    <aside className="absolute right-0 h-full w-[100vw] sm:w-80 sm:relative sm:h-auto border-l border-white/10 bg-[#050505]/95 sm:bg-white/[0.02] backdrop-blur-3xl flex flex-col shadow-[-10px_0_40px_rgba(0,0,0,0.3)] z-40 sm:z-30 transition-all">
      <div className="p-6 border-b border-white/5 flex items-center justify-between">
        <h2 className="font-bold text-white tracking-tight">{activeTab === 'participants' ? 'Participants' : 'In-Call Messages'}</h2>
        <div className="flex items-center gap-2">
          {activeTab === 'participants' && isSelfHost && (
            <div className="flex gap-2">
              <button 
                onClick={onUnmuteAll}
                className="text-[10px] font-bold text-green-500 hover:text-green-400 bg-green-500/10 px-2 py-1 rounded-lg transition-all border border-green-500/10 hover:bg-green-500 hover:text-white"
              >
                Unmute All
              </button>
              <button 
                onClick={onMuteAll}
                className="text-[10px] font-bold text-red-500 hover:text-red-400 bg-red-500/10 px-2 py-1 rounded-lg transition-all border border-red-500/10 hover:bg-red-500 hover:text-white"
              >
                Mute All
              </button>
            </div>
          )}
          <button onClick={onClose} className="text-slate-500 hover:text-white">✕</button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {activeTab === 'participants' ? (
          <div className="space-y-4">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold text-white border border-blue-500/30">
                 {user?.name?.charAt(0) || 'Y'}
               </div>
               <div className="flex-1">
                 <p className="text-sm font-medium text-white">{user?.name || 'You'} (Self)</p>
                 <p className="text-xs text-blue-400 font-bold">{getParticipantRole(user?.id)}</p>
               </div>
               {isMicOn ? <Mic className="w-4 h-4 text-slate-500" /> : <MicOff className="w-4 h-4 text-red-500" />}
             </div>
             
             {remoteUsers.map((rUser) => {
                const rRole = getParticipantRole(rUser.uid);
                const rName = participantsInfo.find((p: any) => Number(p.user_id) === Number(rUser.uid))?.name || `User ${rUser.uid}`;

                return (
                  <div key={rUser.uid} className="flex items-center gap-3 group/member">
                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold text-slate-400 border border-white/5">
                      {rName.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{rName}</p>
                      <p className="text-xs text-slate-400">{rRole}</p>
                    </div>
                    
                    <div className="flex items-center gap-2 opacity-0 group-hover/member:opacity-100 transition-opacity">
                      {isSelfHost && breakoutState.length > 0 && (
                        <div className="relative group/rooms">
                          <button className="p-1.5 rounded-lg bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all">
                            <LayoutGrid className="w-3.5 h-3.5" />
                          </button>
                          <div className="absolute right-0 bottom-full mb-2 hidden group-hover/rooms:block bg-slate-900 border border-white/10 rounded-xl shadow-2xl min-w-[120px] overflow-hidden z-50">
                            <button 
                              onClick={() => onMoveParticipant(Number(rUser.uid), null)}
                              className="w-full text-left px-4 py-2 text-[10px] text-slate-400 hover:bg-white/5 hover:text-white"
                            >
                              Main Room
                            </button>
                            {breakoutState.map((room) => (
                              <div key={room.id} className="border-t border-white/5">
                                <button 
                                  onClick={() => onMoveParticipant(Number(rUser.uid), room.id)}
                                  className="w-full text-left px-4 py-2 text-[10px] text-slate-400 hover:bg-white/5 hover:text-white"
                                >
                                  Move: {room.title}
                                </button>
                                {(rRole === 'Co-Host' || rRole === 'Host') && (
                                  <button 
                                    onClick={() => onAssignLead(Number(rUser.uid), room.id)}
                                    className="w-full text-left px-4 py-2 text-[9px] text-indigo-400 hover:bg-indigo-600/10 hover:text-indigo-300"
                                  >
                                    Set as Lead
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {isSelfHost && rRole === 'Participant' && !isParticipantGuest(rUser.uid) && (
                        <button 
                          onClick={() => onPromote(Number(rUser.uid))}
                          title="Make Co-Host"
                          className="p-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white transition-all"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                      )}
                      
                      {isSelfHost && (
                        <>
                          <button 
                            onClick={() => onToggleAudio(rUser.uid, rUser.hasAudio)}
                            title={rUser.hasAudio ? "Force Mute" : "Request Unmute"}
                            className={`p-1.5 rounded-lg transition-all ${rUser.hasAudio ? 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white' : 'bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white'}`}
                          >
                            {rUser.hasAudio ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                          </button>
                          <button 
                            onClick={() => onToggleVideo(rUser.uid, rUser.hasVideo)}
                            title={rUser.hasVideo ? "Force Video Off" : "Request Video On"}
                            className={`p-1.5 rounded-lg transition-all ${rUser.hasVideo ? 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white' : 'bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white'}`}
                          >
                            {rUser.hasVideo ? <VideoOff className="w-3.5 h-3.5" /> : <VideoIcon className="w-3.5 h-3.5" />}
                          </button>
                        </>
                      )}
                      {!isSelfHost && (
                        rUser.hasAudio ? <Mic className="w-4 h-4 text-slate-500" /> : <MicOff className="w-4 h-4 text-red-500" />
                      )}
                    </div>
                  </div>
                );
              })}
             
              <div className="mt-4 flex flex-col gap-2">
                <button 
                  onClick={() => {
                    const link = `${window.location.origin}/meeting/${meetingId}`;
                    navigator.clipboard.writeText(link);
                    toast.success('Internal meeting link copied to clipboard!');
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                >
                  <UserPlus className="w-4 h-4" />
                  Copy Internal Link
                </button>

                {isSelfHost && (
                  <button 
                    onClick={onGenerateGuestLink}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-indigo-500/30 text-indigo-400 hover:text-white hover:bg-indigo-600/20 transition-all text-sm font-medium"
                  >
                    <Lock className="w-4 h-4" />
                    Generate Guest Link
                  </button>
                )}
              </div>
          </div>
        ) : (
          <div className="flex flex-col h-[calc(100vh-140px)]">
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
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
            
            <form onSubmit={onSendMessage} className="mt-4 pt-4 border-t border-white/5">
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
