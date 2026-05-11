'use client';

import React, { useEffect, useState } from 'react';
import {
  Shield,
  Search,
  Filter,
  Calendar,
  User,
  Video,
  MessageSquare,
  Film,
  RefreshCw,
  FileText,
  Clock,
  ExternalLink,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { authenticatedFetch } from '@/lib/api';
import { toast } from 'sonner';

interface AuditLog {
  id: string;
  action_type: string;
  description: string;
  created_at: string;
  user_name: string;
  meeting_title: string;
  metadata: any;
}

export default function AuditTab() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  const fetchLogs = async (page = 1) => {
    setIsLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/analytics/tenant-logs?page=${page}&limit=10`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setLogs(data.data.logs);
        setTotal(data.data.total);
        setCurrentPage(data.data.page);
      }
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => {
    const desc = log.description || '';
    const userName = log.user_name || 'System';
    const meetingTitle = log.meeting_title || 'N/A';

    const matchesSearch =
      desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      meetingTitle.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterType === 'all') return matchesSearch;
    if (filterType === 'meeting') return matchesSearch && (log.action_type.includes('MEETING') || log.action_type.includes('PARTICIPANT'));
    if (filterType === 'chat') return matchesSearch && log.action_type.includes('CHAT');
    if (filterType === 'recording') return matchesSearch && log.action_type.includes('RECORDING');
    return matchesSearch;
  });

  const getIcon = (type: string) => {
    if (type.includes('MEETING')) return <Video className="w-4 h-4" />;
    if (type.includes('CHAT')) return <MessageSquare className="w-4 h-4" />;
    if (type.includes('RECORDING')) return <Film className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  const getStatusColor = (type: string) => {
    if (type.includes('MEETING')) return 'bg-indigo-50 text-indigo-600 border-indigo-100';
    if (type.includes('CHAT')) return 'bg-blue-50 text-blue-600 border-blue-100';
    if (type.includes('RECORDING')) return 'bg-purple-50 text-purple-600 border-purple-100';
    return 'bg-slate-50 text-slate-600 border-slate-100';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent tracking-tight">
            Governance & Audit
          </h1>
          <p className="text-slate-500 mt-2 text-sm font-medium">Compliance-grade activity tracking for your organization.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchLogs(currentPage)}
            disabled={isLoading}
            className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 transition-all shadow-sm"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-2 relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
          <input
            type="text"
            placeholder="Search logs by user, meeting, or action..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 outline-none focus:border-indigo-500/30 focus:ring-4 focus:ring-indigo-500/5 transition-all font-medium"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 outline-none focus:border-indigo-500/30 transition-all font-bold appearance-none cursor-pointer"
          >
            <option value="all">All Events</option>
            <option value="meeting">Meetings</option>
            <option value="chat">Chat Messages</option>
            <option value="recording">Recordings</option>
          </select>
        </div>
      </div>

      {/* Logs List */}
      <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden">
        {/* Desktop Table View */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Timestamp</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">User</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Resource</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Action</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-8 py-6"><div className="h-4 bg-slate-100 rounded-lg w-full" /></td>
                  </tr>
                ))
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => {
                  const userName = log.user_name || 'System';
                  return (
                    <tr key={log.id} className="group hover:bg-slate-50 transition-all duration-300">
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="text-slate-800 font-bold text-sm tracking-tight">
                            {new Date(log.created_at).toLocaleDateString()}
                          </span>
                          <div className="flex items-center gap-1.5 mt-1 text-slate-400 font-black text-[10px] uppercase tracking-widest">
                            <Clock className="w-3 h-3" />
                            {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-black text-xs border border-slate-200">
                            {userName.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm font-black text-slate-800 tracking-tight">{userName}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${getStatusColor(log.action_type)}`}>
                            {getIcon(log.action_type)}
                          </div>
                          <span className="text-sm font-bold text-slate-600 truncate max-w-[150px]">{log.meeting_title || 'N/A'}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="space-y-1">
                          <span className="text-sm text-slate-800 font-medium block leading-tight">{log.description}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{log.action_type}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <button
                          onClick={() => console.log('Metadata:', log.metadata)}
                          className="p-2.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-100 transition-all"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto mb-4">
                      <Shield className="w-6 h-6 text-slate-200" />
                    </div>
                    <p className="text-sm font-black text-slate-800 tracking-tight">No logs found</p>
                    <p className="text-xs text-slate-400 mt-1 font-medium">Try adjusting your filters or search query.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Layout */}
        <div className="lg:hidden divide-y divide-slate-50">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={`audit-skeleton-${i}`} className="p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
                  <div className="h-6 w-20 bg-slate-100 rounded-lg animate-pulse" />
                </div>
                <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                <div className="h-3 w-32 bg-slate-100 rounded animate-pulse" />
              </div>
            ))
          ) : filteredLogs.length > 0 ? (
            filteredLogs.map((log) => {
              const userName = log.user_name || 'System';
              return (
                <div key={log.id} className="p-6 space-y-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-black text-xs border border-slate-200">
                        {userName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800 tracking-tight">{userName}</p>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-0.5">
                          {new Date(log.created_at).toLocaleDateString()} • {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className={`w-8 h-8 rounded-xl border flex-shrink-0 flex items-center justify-center ${getStatusColor(log.action_type)}`}>
                      {getIcon(log.action_type)}
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-sm text-slate-800 font-medium leading-relaxed">{log.description}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-100">
                        {log.action_type}
                      </span>
                      {log.meeting_title && (
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest truncate max-w-[120px]">
                          • {log.meeting_title}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-16 text-center">
              <div className="w-16 h-16 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-slate-200" />
              </div>
              <p className="text-sm font-black text-slate-800 tracking-tight">No logs found</p>
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {logs.length > 0 && (
          <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
              Showing <span className="text-slate-800">{(currentPage - 1) * 10 + 1} - {Math.min(currentPage * 10, total)}</span> of <span className="text-slate-800">{total}</span> logs
            </p>
            
            {total > 10 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchLogs(currentPage - 1)}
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
                          onClick={() => fetchLogs(p as number)}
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
                  onClick={() => fetchLogs(currentPage + 1)}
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
