import React from 'react';
import { HardDrive, Play, Download, Trash2, Clock, Film, RefreshCw } from 'lucide-react';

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
  isDeletingRecording
}: RecordingsTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tight">
            Recording Library
          </h1>
          <p className="text-sm text-slate-500 mt-1 hidden sm:block">Browse and manage your meeting session recordings.</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] border border-slate-800">
            <HardDrive className="w-4 h-4 text-slate-500" />
            <span className="text-xs text-slate-400 font-medium">{recordings.length} recording{recordings.length !== 1 ? 's' : ''}</span>
          </div>
          <button
            onClick={() => fetchRecordings()}
            className="group p-2.5 rounded-xl bg-white/[0.04] border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-all"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 rounded-2xl overflow-hidden">
        {isRecordingsLoading ? (
          <div className="p-20 text-center">
            <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 text-sm font-medium">Loading recordings...</p>
          </div>
        ) : recordings.length === 0 ? (
          <div className="p-20 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600/10 to-pink-600/5 border border-purple-500/10 flex items-center justify-center mx-auto">
              <Film className="w-7 h-7 text-purple-500/60" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">No recordings yet</h3>
              <p className="text-sm text-slate-500 max-w-xs mx-auto mt-1">Start recording a meeting session and it will appear here.</p>
            </div>
          </div>
        ) : (
          <>
          <table className="w-full hidden lg:table">
            <thead>
              <tr className="border-b border-slate-800/80">
                <th className="text-left px-6 py-4 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Recording</th>
                <th className="text-left px-6 py-4 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Duration</th>
                <th className="text-left px-6 py-4 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Size</th>
                <th className="text-left px-6 py-4 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Status</th>
                <th className="text-left px-6 py-4 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Date</th>
                <th className="text-right px-6 py-4 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {recordings.map((rec: any) => (
                <tr key={rec.id} className="group hover:bg-white/[0.02] transition-colors duration-200">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/15 to-pink-600/10 border border-purple-500/15 flex items-center justify-center">
                        <Play className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <span className="text-sm font-medium text-white">{rec.meeting_title || `Meeting Recording`}</span>
                        <p className="text-[10px] text-slate-600 font-mono mt-0.5">{rec.meeting_id?.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-600" />
                      <span className="text-sm text-slate-400 font-mono">{formatDuration(rec.duration_seconds)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-400 font-mono">{formatFileSize(rec.size_bytes)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide ${
                      rec.status === 'ready'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                        : rec.status === 'processing'
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                          : 'bg-slate-800/80 text-slate-500'
                    }`}>
                      {rec.status === 'processing' && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                      {rec.status === 'ready' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                      {rec.status || 'unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm text-white font-medium">{new Date(rec.created_at).toLocaleDateString()}</span>
                      <span className="text-[10px] text-slate-500 mt-0.5">{new Date(rec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        onClick={() => { setActiveVideo(rec); setIsVideoModalOpen(true); }}
                        title="Watch"
                        className="p-2 rounded-lg bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white transition-all"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      {rec.storage_path && (
                        <button
                          title="Download"
                          className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white transition-all"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteRecording(rec.id)}
                        disabled={isDeletingRecording === rec.id}
                        title="Delete"
                        className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Mobile Card Layout */}
          <div className="lg:hidden divide-y divide-slate-800/50">
            {recordings.map((rec: any) => (
              <div key={rec.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/15 to-pink-600/10 border border-purple-500/15 flex items-center justify-center flex-shrink-0">
                      <Play className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{rec.meeting_title || 'Meeting Recording'}</p>
                      <p className="text-[10px] text-slate-600 font-mono mt-0.5">{rec.meeting_id?.slice(0, 8)}...</p>
                    </div>
                  </div>
                  <span className={`flex-shrink-0 inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide ${
                    rec.status === 'ready' ? 'bg-emerald-500/15 text-emerald-400' :
                    rec.status === 'processing' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-800/80 text-slate-500'
                  }`}>
                    {rec.status === 'processing' && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                    {rec.status || 'unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDuration(rec.duration_seconds)}</span>
                    <span>{formatFileSize(rec.size_bytes)}</span>
                    <span>{new Date(rec.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setActiveVideo(rec); setIsVideoModalOpen(true); }} className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-600/10 transition-all">
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    {rec.storage_path && (
                      <button className="p-1.5 rounded-lg text-slate-400 hover:bg-white/[0.06] transition-all">
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button onClick={() => handleDeleteRecording(rec.id)} disabled={isDeletingRecording === rec.id} className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-all disabled:opacity-50">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>
    </div>
  );
}
