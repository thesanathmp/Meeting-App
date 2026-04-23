import React, { useState } from 'react';
import { Plus, Hash, MessageSquare, Send, ChevronLeft } from 'lucide-react';

interface ChatTabProps {
  channels: any[];
  activeChannel: any;
  setActiveChannel: (ch: any) => void;
  setIsCreateChannelModalOpen: (val: boolean) => void;
  channelMessages: any[];
  user: any;
  members: any[];
  isChatLoading: boolean;
  isMessagesLoading: boolean;
  chatInput: string;
  setChatInput: (val: string) => void;
  handleSendMessage: (e: React.FormEvent) => void;
}

export default function ChatTab({
  channels,
  activeChannel,
  setActiveChannel,
  setIsCreateChannelModalOpen,
  channelMessages,
  user,
  members,
  isChatLoading,
  isMessagesLoading,
  chatInput,
  setChatInput,
  handleSendMessage
}: ChatTabProps) {
  const [showChannelList, setShowChannelList] = useState(!activeChannel);

  return (
    <div className="h-[calc(100vh-120px)] sm:h-[calc(100vh-160px)] flex flex-col sm:flex-row bg-gradient-to-br from-slate-950/80 to-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-xl">
      {/* Channel Sidebar */}
      <div className={`${showChannelList ? 'flex' : 'hidden'} sm:flex w-full sm:w-56 lg:w-64 border-b sm:border-b-0 sm:border-r border-slate-800/80 flex-col bg-slate-950/60 flex-shrink-0`}>
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-indigo-400" />
            <h3 className="font-bold text-white text-sm">Channels</h3>
          </div>
          <button
            onClick={() => setIsCreateChannelModalOpen(true)}
            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-400 hover:text-white transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5 custom-scrollbar">
          {channels.map((ch) => (
            <button
              key={ch.id}
              onClick={() => { setActiveChannel(ch); setShowChannelList(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${activeChannel?.id === ch.id
                ? 'bg-gradient-to-r from-blue-600/15 to-indigo-600/10 text-blue-400 border border-blue-500/20 shadow-sm shadow-blue-500/5'
                : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
              }`}
            >
              <Hash className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate font-medium">{ch.name}</span>
            </button>
          ))}
          {isChatLoading && (
            <div className="flex items-center justify-center py-6">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {!isChatLoading && channels.length === 0 && (
            <div className="text-center py-8 px-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800/60 flex items-center justify-center mx-auto mb-3">
                <Hash className="w-5 h-5 text-slate-600" />
              </div>
              <p className="text-xs text-slate-500">No channels yet</p>
              <p className="text-[10px] text-slate-600 mt-1">Create one to start chatting</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Window */}
      <div className={`${!showChannelList ? 'flex' : 'hidden'} sm:flex flex-1 flex-col min-w-0`}>
        {activeChannel ? (
          <>
            {/* Channel Header */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/30 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <button className="sm:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all" onClick={() => setShowChannelList(true)}>
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="w-8 h-8 rounded-lg bg-indigo-600/15 flex items-center justify-center">
                  <Hash className="w-4 h-4 text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">{activeChannel.name}</h3>
                  <p className="text-[10px] text-slate-500">{channelMessages.length} messages</p>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 custom-scrollbar">
              {channelMessages.map((msg, i) => {
                const isOwn = msg.sender_id === user?.id;
                const senderName = isOwn ? 'You' : (members.find(m => m.id === msg.sender_id)?.name || 'Member');
                const colors = ['text-blue-400', 'text-indigo-400', 'text-purple-400', 'text-pink-400', 'text-emerald-400', 'text-amber-400'];
                const nameColor = isOwn ? 'text-blue-400' : colors[senderName.charCodeAt(0) % colors.length];

                return (
                  <div key={msg.id || i} className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`text-[10px] font-bold ${nameColor}`}>
                        {senderName}
                      </span>
                      <span className="text-[9px] text-slate-600">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className={`px-4 py-2.5 rounded-2xl text-sm max-w-[75%] break-words leading-relaxed ${isOwn
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-md shadow-lg shadow-blue-600/10'
                      : 'bg-white/[0.05] text-slate-200 rounded-bl-md border border-white/[0.06]'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                );
              })}
              {isMessagesLoading && (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {channelMessages.length === 0 && !isMessagesLoading && (
                <div className="h-full flex flex-col items-center justify-center text-center px-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600/10 to-purple-600/5 border border-indigo-500/10 flex items-center justify-center mb-4">
                    <MessageSquare className="w-7 h-7 text-indigo-400/40" />
                  </div>
                  <p className="text-sm font-bold text-slate-400">No messages yet</p>
                  <p className="text-xs text-slate-600 mt-1">Start the conversation in <span className="text-indigo-400">#{activeChannel.name}</span></p>
                </div>
              )}
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-800/80 bg-slate-950/30">
              <div className="relative group">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message #${activeChannel.name}...`}
                  className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-blue-500/40 rounded-xl px-5 py-3.5 pr-14 text-sm text-white placeholder:text-slate-500 transition-all focus:ring-4 focus:ring-blue-500/5 outline-none hover:bg-white/[0.06]"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white transition-all shadow-lg shadow-blue-600/20 active:scale-90 disabled:opacity-30 disabled:shadow-none"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600/10 to-purple-600/5 border border-indigo-500/10 flex items-center justify-center">
              <MessageSquare className="w-9 h-9 text-indigo-400/30" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-400">Select a channel</p>
              <p className="text-xs text-slate-600 mt-1">Choose a channel from the sidebar to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
