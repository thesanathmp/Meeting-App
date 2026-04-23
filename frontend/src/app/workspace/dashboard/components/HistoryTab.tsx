import React from 'react';
import { Video, Clock, Lock, Edit2, Trash2, ArrowUpRight, RefreshCw } from 'lucide-react';

interface HistoryTabProps {
  meetings: any[];
  fetchMeetings: () => void;
  handleGenerateGuestLink: (id: string) => void;
  setEditingMeeting: (meeting: any) => void;
  setIsEditMeetingModalOpen: (val: boolean) => void;
  handleDeleteMeeting: (id: string) => void;
  isDeleteMeetingLoading: string | null;
  router: any;
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide ${
      status === 'live'
        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
        : status === 'ended'
          ? 'bg-slate-800/80 text-slate-500'
          : 'bg-blue-600/15 text-blue-400 border border-blue-500/20'
    }`}>
      {status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
      {status}
    </span>
  );
}

export default function HistoryTab({
  meetings,
  fetchMeetings,
  handleGenerateGuestLink,
  setEditingMeeting,
  setIsEditMeetingModalOpen,
  handleDeleteMeeting,
  isDeleteMeetingLoading,
  router
}: HistoryTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tight">
            Meeting History
          </h1>
          <p className="text-slate-500 mt-1 text-sm hidden sm:block">Review all past and scheduled sessions.</p>
        </div>
        <button
          onClick={() => fetchMeetings()}
          className="group p-2.5 rounded-xl bg-white/[0.04] border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-all"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
        </button>
      </div>

      <div className="bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 rounded-2xl overflow-hidden">
        {/* Desktop Table */}
        <table className="w-full text-left border-collapse hidden lg:table">
          <thead>
            <tr className="border-b border-slate-800/80">
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Meeting Title</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Date & Time</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Duration</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {meetings.map((meeting: any) => (
              <tr key={meeting.id} className="group hover:bg-white/[0.02] transition-colors duration-200">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600/20 to-purple-600/10 border border-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <Video className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium text-white">{meeting.title}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-400">
                  <div className="flex flex-col">
                    <span className="text-white font-medium text-[13px]">{new Date(meeting.start_time || meeting.startTime).toLocaleDateString()}</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">{new Date(meeting.start_time || meeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-600" />
                    <span className="font-mono text-[13px]">
                      {Math.round((new Date(meeting.end_time || meeting.endTime).getTime() - new Date(meeting.start_time || meeting.startTime).getTime()) / 60000)} mins
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={meeting.status} />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity duration-200">
                    <button onClick={() => handleGenerateGuestLink(meeting.id)} title="Guest Link" className="p-2 rounded-lg bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white transition-all">
                      <Lock className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => { setEditingMeeting({ ...meeting }); setIsEditMeetingModalOpen(true); }} className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white transition-all">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteMeeting(meeting.id)} disabled={isDeleteMeetingLoading === meeting.id} className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all disabled:opacity-50">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => router.push(`/meeting/${meeting.id}`)} className="p-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white transition-all shadow-lg shadow-blue-600/20">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile Card Layout */}
        <div className="lg:hidden divide-y divide-slate-800/50">
          {meetings.map((meeting: any) => {
            const startDate = new Date(meeting.start_time || meeting.startTime);
            const endDate = new Date(meeting.end_time || meeting.endTime);
            const durationMins = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
            return (
              <div key={meeting.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600/20 to-purple-600/10 border border-indigo-500/10 flex items-center justify-center text-indigo-400 flex-shrink-0">
                      <Video className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{meeting.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{startDate.toLocaleDateString()} · {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <StatusBadge status={meeting.status} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="w-3 h-3" />
                    <span className="text-xs font-mono">{durationMins} mins</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleGenerateGuestLink(meeting.id)} className="p-1.5 rounded-lg text-indigo-400 hover:bg-indigo-600/10 transition-all">
                      <Lock className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => { setEditingMeeting({ ...meeting }); setIsEditMeetingModalOpen(true); }} className="p-1.5 rounded-lg text-slate-400 hover:bg-white/[0.06] transition-all">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteMeeting(meeting.id)} disabled={isDeleteMeetingLoading === meeting.id} className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-all disabled:opacity-50">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => router.push(`/meeting/${meeting.id}`)} className="p-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {meetings.length === 0 && (
          <div className="p-12 sm:p-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/60 flex items-center justify-center mx-auto mb-4">
              <Video className="w-6 h-6 text-slate-600" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No meetings found</h3>
            <p className="text-slate-500 text-sm italic">Schedule your first meeting to see it here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
