import { HardDrive, Play, Download, Trash2, Clock, Film, RefreshCw, Layers, ChevronLeft, ChevronRight } from 'lucide-react';

interface RecordingsTabProps {
  recordings: any[];
  isRecordingsLoading: boolean;
  fetchRecordings: () => void;
  formatDuration: (seconds: number) => string;
  formatFileSize: (bytes: number) => string;
  setActiveVideo: (rec: any) => void;
  setIsVideoModalOpen: (val: boolean) => void;
  handleDeleteRecording: (id: string) => void;
  isDeletingRecording: string | null;
  total: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export default function RecordingsTab({
  recordings,
  isRecordingsLoading,
  fetchRecordings,
  formatDuration,
  formatFileSize,
  setActiveVideo,
  setIsVideoModalOpen,
  handleDeleteRecording,
  isDeletingRecording,
  total,
  currentPage,
  onPageChange
}: RecordingsTabProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent tracking-tight">
            Recording Library
          </h1>
          <p className="text-sm text-slate-500 mt-2 hidden sm:block font-medium">Browse and manage all meeting session recordings from your cloud storage.</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex-1 sm:flex-none flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
              <HardDrive className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="flex flex-col min-w-0">
               <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest leading-none">Storage</span>
               <span className="text-sm text-slate-800 font-black tracking-tight mt-0.5 truncate">{total} Total</span>
            </div>
          </div>
          <button
            onClick={() => fetchRecordings()}
            className="group w-12 h-12 flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-500/5 transition-all flex-shrink-0"
            title="Refresh Library"
          >
            <RefreshCw className={`w-5 h-5 ${isRecordingsLoading ? 'animate-spin' : 'group-hover:rotate-180'} transition-all duration-500`} />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden">
        {isRecordingsLoading && recordings.length === 0 ? (
          <>
          <table className="w-full hidden lg:table">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Recording Details</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Duration</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Storage Size</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Created At</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={`rec-skeleton-${i}`}>
                   <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-10 rounded-xl bg-slate-100 animate-pulse" />
                      <div className="space-y-2">
                        <div className="h-4 w-32 bg-slate-100 rounded-md animate-pulse" />
                        <div className="h-2 w-16 bg-slate-100 rounded-md animate-pulse" />
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="h-4 w-16 bg-slate-100 rounded-md animate-pulse" />
                  </td>
                  <td className="px-8 py-6">
                    <div className="h-4 w-12 bg-slate-100 rounded-md animate-pulse" />
                  </td>
                  <td className="px-8 py-6">
                    <div className="h-6 w-16 bg-slate-100 rounded-lg animate-pulse" />
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-2">
                      <div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" />
                      <div className="h-2 w-16 bg-slate-100 rounded-md animate-pulse" />
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex justify-end gap-2">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 animate-pulse" />
                      <div className="w-10 h-10 rounded-xl bg-slate-50 animate-pulse" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile Skeleton */}
          <div className="lg:hidden divide-y divide-slate-50">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={`rec-skeleton-mobile-${i}`} className="p-6 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-slate-100 rounded-md animate-pulse" />
                    <div className="h-2 w-16 bg-slate-100 rounded-md animate-pulse" />
                  </div>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" />
                  <div className="flex gap-2">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                    <div className="w-9 h-9 rounded-xl bg-slate-50 animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
        ) : recordings.length === 0 ? (
          <div className="p-24 text-center bg-slate-50/50">
            <div className="w-24 h-24 rounded-[3rem] bg-white border border-slate-100 flex items-center justify-center mx-auto mb-8 shadow-sm">
              <Film className="w-10 h-10 text-slate-200" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">No recordings captured</h3>
              <p className="text-slate-500 max-w-sm mx-auto mt-2 font-medium">Capture your important moments. All recorded sessions will automatically sync to this library.</p>
            </div>
          </div>
        ) : (
          <>
          <table className="w-full hidden lg:table">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Recording Details</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Duration</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Storage Size</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Created At</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recordings.map((rec: any) => (
                <tr key={rec.id} className="group hover:bg-slate-50 transition-all duration-300">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="relative group/play">
                        <div className="w-14 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 group-hover/play:bg-indigo-600 group-hover/play:text-white transition-all shadow-sm">
                           <Layers className="w-5 h-5" />
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/play:opacity-100 pointer-events-none">
                           <Play className="w-4 h-4 text-white fill-current" />
                        </div>
                      </div>
                      <div>
                        <span className="text-sm font-black text-slate-800 tracking-tight group-hover:text-indigo-600 transition-colors">{rec.meeting_title || `Meeting Recording`}</span>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">ID: {rec.meeting_id?.slice(0, 8)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Clock className="w-4 h-4 text-slate-300" />
                      <span className="text-sm font-bold tracking-tight">{formatDuration(rec.duration_seconds)}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-sm text-slate-500 font-bold">{formatFileSize(rec.size_bytes)}</td>
                  <td className="px-8 py-6">
                    <span className={`inline-flex items-center gap-2 text-[10px] px-3 py-1.5 rounded-xl font-black uppercase tracking-widest border ${
                      rec.status === 'ready'
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                        : rec.status === 'processing'
                          ? 'bg-amber-50 text-amber-600 border-amber-100'
                          : 'bg-slate-50 text-slate-400 border-slate-100'
                    }`}>
                      {rec.status === 'processing' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
                      {rec.status === 'ready' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                      {rec.status || 'unknown'}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="text-sm text-slate-800 font-bold tracking-tight">{new Date(rec.created_at).toLocaleDateString()}</span>
                      <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{new Date(rec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <button
                        onClick={() => { setActiveVideo(rec); setIsVideoModalOpen(true); }}
                        title="Watch Recording"
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 shadow-sm transition-all"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                      {rec.storage_path && (
                        <button
                          title="Download File"
                          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 shadow-sm transition-all"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteRecording(rec.id)}
                        disabled={isDeletingRecording === rec.id}
                        title="Remove Permanently"
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-red-600 hover:border-red-100 shadow-sm transition-all disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Mobile Card Layout */}
          <div className="lg:hidden divide-y divide-slate-50">
            {recordings.map((rec: any) => (
              <div key={rec.id} className="p-6 space-y-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-indigo-600 flex-shrink-0 shadow-sm">
                      <Layers className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-800 truncate tracking-tight">{rec.meeting_title || 'Meeting Recording'}</p>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{new Date(rec.created_at).toLocaleDateString()} • {new Date(rec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <span className={`flex-shrink-0 inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1.5 rounded-xl font-black uppercase tracking-widest border ${
                    rec.status === 'ready' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                    rec.status === 'processing' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-400 border-slate-100'
                  }`}>
                    {rec.status === 'processing' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
                    {rec.status || 'unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-50 mt-2">
                  <div className="flex items-center gap-3 text-[10px] text-slate-400 font-black uppercase tracking-widest">
                    <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{formatDuration(rec.duration_seconds)}</span>
                    <span className="w-1 h-1 bg-slate-200 rounded-full" />
                    <span>{formatFileSize(rec.size_bytes)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => { setActiveVideo(rec); setIsVideoModalOpen(true); }} 
                      title="Play"
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-indigo-600 shadow-sm active:scale-95 transition-all"
                    >
                      <Play className="w-4.5 h-4.5 fill-current" />
                    </button>
                    {rec.storage_path && (
                      <button 
                        title="Download"
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 shadow-sm active:scale-95 transition-all"
                      >
                        <Download className="w-4.5 h-4.5" />
                      </button>
                    )}
                    <button 
                      onClick={() => handleDeleteRecording(rec.id)} 
                      disabled={isDeletingRecording === rec.id} 
                      title="Delete"
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-red-500 shadow-sm disabled:opacity-50 active:scale-95 transition-all"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Pagination Footer */}
          {recordings.length > 0 && (
            <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                Showing <span className="text-slate-800">{(currentPage - 1) * 10 + 1} - {Math.min(currentPage * 10, total)}</span> of <span className="text-slate-800">{total}</span> recordings
              </p>
              
              {total > 10 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1 || isRecordingsLoading}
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
                            disabled={isRecordingsLoading}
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
                    disabled={currentPage >= Math.ceil(total / 10) || isRecordingsLoading}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
}
