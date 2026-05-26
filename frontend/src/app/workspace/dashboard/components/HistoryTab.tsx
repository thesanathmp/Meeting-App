import { Video, Clock, Lock, Edit2, Trash2, ArrowUpRight, RefreshCw, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

interface HistoryTabProps {
  meetings: any[];
  fetchMeetings: () => void;
  handleGenerateGuestLink: (id: string) => void;
  setEditingMeeting: (meeting: any) => void;
  setIsEditMeetingModalOpen: (val: boolean) => void;
  handleDeleteMeeting: (id: string) => void;
  isDeleteMeetingLoading: string | null;
  total: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  isLoading: boolean;
  router: any;
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase tracking-widest border ${status === 'live'
      ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
      : status === 'ended'
        ? 'bg-slate-50 text-slate-400 border-slate-100'
        : 'bg-indigo-50 text-indigo-600 border-indigo-100'
      }`}>
      {status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />}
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
  total,
  currentPage,
  onPageChange,
  isLoading,
  router
}: HistoryTabProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent tracking-tight">
            Meeting History
          </h1>
          <p className="text-slate-500 mt-2 text-sm hidden sm:block font-medium">Review and manage all your past and upcoming sessions.</p>
        </div>
        <button
          onClick={() => onPageChange(1)}
          disabled={isLoading}
          className="group w-12 h-12 flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-500/5 transition-all disabled:opacity-50"
          title="Refresh History"
        >
          <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : 'group-hover:rotate-180'} transition-all duration-500`} />
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden">
        {/* Desktop Table */}
        <table className="w-full text-left border-collapse hidden lg:table">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Session Title</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Date & Time</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Duration</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Settings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`history-skeleton-${i}`}>
                   <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-slate-100 animate-pulse" />
                      <div className="h-4 w-32 bg-slate-100 rounded-md animate-pulse" />
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="space-y-2">
                      <div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" />
                      <div className="h-2 w-16 bg-slate-100 rounded-md animate-pulse" />
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="h-4 w-16 bg-slate-100 rounded-md animate-pulse" />
                  </td>
                  <td className="px-8 py-5">
                    <div className="h-6 w-16 bg-slate-100 rounded-lg animate-pulse" />
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex justify-end gap-2">
                      <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                      <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                      <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              Array.isArray(meetings) && meetings.map((meeting: any) => meeting && meeting.id && (
                <tr key={meeting.id} className="group hover:bg-slate-50 transition-all duration-300">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm group-hover:bg-white transition-colors">
                        <Video className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-black text-slate-800 tracking-tight">{meeting.title}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col">
                      <span className="text-slate-800 font-bold text-sm tracking-tight">{new Date(meeting.start_time || meeting.startTime).toLocaleDateString()}</span>
                      <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{new Date(meeting.start_time || meeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Clock className="w-4 h-4 text-slate-300" />
                      <span className="font-bold text-sm">
                        {Math.round((new Date(meeting.end_time || meeting.endTime).getTime() - new Date(meeting.start_time || meeting.startTime).getTime()) / 60000)} mins
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <StatusBadge status={meeting.status} />
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-2 opacity-100 group-hover:opacity-100 transition-all duration-300">
                      <button onClick={() => handleGenerateGuestLink(meeting.id)} title="Guest Link" className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 shadow-sm transition-all">
                        <Lock className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => {
                          if (meeting.status === 'live' || meeting.status === 'ended') return;
                          setEditingMeeting({ ...meeting }); 
                          setIsEditMeetingModalOpen(true); 
                        }} 
                        disabled={meeting.status === 'live' || meeting.status === 'ended'}
                        title={meeting.status === 'live' ? "Cannot edit live meeting" : meeting.status === 'ended' ? "Historical record (read-only)" : "Edit Meeting"} 
                        className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-all shadow-sm ${
                          meeting.status === 'live' || meeting.status === 'ended'
                            ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed opacity-50'
                            : 'bg-white border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100'
                        }`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteMeeting(meeting.id)} disabled={isDeleteMeetingLoading === meeting.id} title="Delete" className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-red-600 hover:border-red-100 shadow-sm transition-all disabled:opacity-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => meeting.status !== 'ended' && router.push(`/meeting?id=${meeting.id}`)} 
                        disabled={meeting.status === 'ended'}
                        title={meeting.status === 'ended' ? "Meeting Ended" : "Enter Room"} 
                        className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all ${
                          meeting.status === 'ended' 
                            ? 'bg-slate-100 text-slate-300 cursor-not-allowed' 
                            : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 active:scale-95'
                        }`}
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Mobile Card Layout */}
        <div className="lg:hidden divide-y divide-slate-50">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={`history-skeleton-mobile-${i}`} className="p-5 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 animate-pulse flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-slate-100 rounded-md animate-pulse" />
                    <div className="h-3 w-20 bg-slate-100 rounded-md animate-pulse" />
                  </div>
                  <div className="h-6 w-16 bg-slate-100 rounded-lg animate-pulse" />
                </div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-4 w-20 bg-slate-100 rounded-md animate-pulse" />
                  <div className="flex gap-2">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                    <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                    <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                  </div>
                </div>
              </div>
            ))
          ) : Array.isArray(meetings) && meetings.map((meeting: any) => {
            if (!meeting || !meeting.id) return null;
            const startDate = new Date(meeting.start_time || meeting.startTime);
            const endDate = new Date(meeting.end_time || meeting.endTime);
            const durationMins = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
            return (
              <div key={meeting.id} className="p-6 space-y-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-indigo-600 flex-shrink-0 shadow-sm">
                      <Video className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-800 truncate tracking-tight">{meeting.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{startDate.toLocaleDateString()}</p>
                        <span className="w-1 h-1 bg-slate-200 rounded-full" />
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={meeting.status} />
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-50 mt-2">
                  <div className="flex items-center gap-2 text-slate-400 font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-[10px] uppercase tracking-widest">{durationMins} mins</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button onClick={() => handleGenerateGuestLink(meeting.id)} title="Guest Link" className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 transition-all shadow-sm">
                      <Lock className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => { 
                        if (meeting.status === 'live' || meeting.status === 'ended') return;
                        setEditingMeeting({ ...meeting }); 
                        setIsEditMeetingModalOpen(true); 
                      }} 
                      disabled={meeting.status === 'live' || meeting.status === 'ended'}
                      title="Edit"
                      className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-all shadow-sm ${
                        meeting.status === 'live' || meeting.status === 'ended'
                          ? 'bg-slate-50 text-slate-300 border-slate-100 opacity-50 cursor-not-allowed'
                          : 'bg-white border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100'
                      }`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteMeeting(meeting.id)} disabled={isDeleteMeetingLoading === meeting.id} title="Delete" className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-red-600 hover:border-red-100 transition-all shadow-sm disabled:opacity-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => meeting.status !== 'ended' && router.push(`/meeting?id=${meeting.id}`)} 
                      disabled={meeting.status === 'ended'}
                      title="Join"
                      className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all shadow-sm ${
                        meeting.status === 'ended' 
                          ? 'bg-slate-100 text-slate-300 cursor-not-allowed' 
                          : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 active:scale-95'
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {meetings.length === 0 && !isLoading && (
          <div className="p-20 text-center bg-slate-50/50">
            <div className="w-20 h-20 rounded-[2.5rem] bg-white border border-slate-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
              <CalendarDays className="w-8 h-8 text-slate-200" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">No meetings found</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto font-medium">Your meeting history and scheduled sessions will appear here once they are created.</p>
          </div>
        )}

        {/* Pagination Footer */}
        {meetings.length > 0 && (
          <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
              Showing <span className="text-slate-800">{(currentPage - 1) * 10 + 1} - {Math.min(currentPage * 10, total)}</span> of <span className="text-slate-800">{total}</span> sessions
            </p>
            
            {total > 10 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={currentPage === 1 || isLoading}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-1">
                  {(() => {
                    const totalPages = Math.ceil(total / 10);
                    const pages = [];
                    const delta = 1;

                    for (let i = 1; i <= totalPages; i++) {
                      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
                        pages.push(i);
                      } else if (pages[pages.length - 1] !== '...') {
                        pages.push('...');
                      }
                    }

                    return pages.map((p, i) => (
                      p === '...' ? (
                        <span key={`sep-${i}`} className="w-10 h-10 flex items-center justify-center text-slate-300 font-black">...</span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => onPageChange(p as number)}
                          disabled={isLoading}
                          className={`w-10 h-10 rounded-xl text-[11px] font-black transition-all ${
                            currentPage === p
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                              : 'bg-white border border-slate-200 text-slate-400 hover:text-slate-800 hover:border-slate-300'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    ));
                  })()}
                </div>

                <button
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={currentPage >= Math.ceil(total / 10) || isLoading}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
