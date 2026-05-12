import { UserPlus, Edit2, Trash2, Shield, Users, X, MessageSquare, Circle, ChevronLeft, ChevronRight } from 'lucide-react';
import { usePresenceStore } from '@/store/presenceStore';

interface MembersTabProps {
  members: any[];
  user: any;
  setIsInviteModalOpen: (val: boolean) => void;
  setEditData: (data: any) => void;
  setIsEditModalOpen: (val: boolean) => void;
  handleDelete: (id: string) => void;
  onStartChat: (member: any) => void;
  total: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  isLoading: boolean;
}

export default function MembersTab({
  members,
  user,
  setIsInviteModalOpen,
  setEditData,
  setIsEditModalOpen,
  handleDelete,
  onStartChat,
  total,
  currentPage,
  onPageChange,
  isLoading
}: MembersTabProps) {
  const { statuses } = usePresenceStore();
  const colors = ['bg-blue-600', 'bg-indigo-600', 'bg-purple-600', 'bg-pink-600', 'bg-emerald-600', 'bg-amber-600', 'bg-cyan-600', 'bg-rose-600'];

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'online': return { color: 'text-emerald-500', bg: 'bg-emerald-500', label: 'Online' };
      case 'in_meeting': return { color: 'text-rose-500', bg: 'bg-rose-500', label: 'In Meeting' };
      default: return { color: 'text-slate-300', bg: 'bg-slate-300', label: 'Offline' };
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent tracking-tight">
            Team Members
          </h1>
          <p className="text-slate-500 mt-2 text-sm hidden sm:block font-medium">Manage all users and their access levels within your workspace.</p>
        </div>
        <button
          onClick={() => setIsInviteModalOpen(true)}
          className="group flex items-center justify-center gap-2.5 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3.5 rounded-2xl text-sm font-black shadow-xl shadow-indigo-600/20 transition-all active:scale-[0.98]"
        >
          <UserPlus className="w-5 h-5" />
          <span>Invite Member</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden">
        {/* Desktop Table */}
        <table className="w-full text-left border-collapse hidden md:table">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Member</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Email Address</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Access Level</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Settings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              // Skeleton Rows
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`}>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-slate-100 animate-pulse shadow-sm" />
                      <div className="space-y-2">
                        <div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" />
                        <div className="h-2 w-16 bg-slate-100 rounded-md animate-pulse" />
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="h-4 w-40 bg-slate-100 rounded-md animate-pulse" />
                  </td>
                  <td className="px-8 py-5">
                    <div className="h-6 w-20 bg-slate-100 rounded-xl animate-pulse" />
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex justify-end gap-2">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 animate-pulse" />
                      <div className="w-10 h-10 rounded-xl bg-slate-50 animate-pulse" />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              members.map((m: any) => {
                const colorIndex = m.name.charCodeAt(0) % colors.length;
                return (
                  <tr key={m.id} className="group hover:bg-slate-50 transition-all duration-300">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className={`w-11 h-11 rounded-2xl ${colors[colorIndex]} flex items-center justify-center text-white text-sm font-black shadow-md overflow-hidden`}>
                          {m.avatar_url ? (
                            <img src={m.avatar_url} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            m.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-800 tracking-tight">{m.name}</span>
                            {m.id === user?.id && (
                              <span className="text-[9px] px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 font-black uppercase tracking-widest">YOU</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <div className={`w-1.5 h-1.5 rounded-full ${getStatusInfo(statuses[m.id] || m.status).bg}`} />
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                              {getStatusInfo(statuses[m.id] || m.status).label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-sm text-slate-500 font-medium">{m.email}</td>
                    <td className="px-8 py-5">
                      <span className={`inline-flex items-center gap-2 text-[10px] px-3 py-1.5 rounded-xl font-black uppercase tracking-widest border ${m.role === 'tenant_admin'
                        ? 'bg-indigo-50 text-indigo-600 border-indigo-100'
                        : 'bg-slate-50 text-slate-500 border-slate-100'
                        }`}>
                        {m.role === 'tenant_admin' && <Shield className="w-3.5 h-3.5" />}
                        {m.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-100 group-hover:opacity-100 transition-all duration-300">
                        {m.id !== user?.id && (
                          <button
                            onClick={() => onStartChat(m)}
                            className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 hover:bg-white border border-transparent hover:border-slate-100 shadow-sm transition-all"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => { setEditData(m); setIsEditModalOpen(true); }}
                          className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-100 shadow-sm transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(m.id)}
                          disabled={m.id === user?.id}
                          className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-white border border-transparent hover:border-slate-100 shadow-sm transition-all disabled:opacity-20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Mobile Card Layout */}
        <div className="md:hidden divide-y divide-slate-50">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={`mob-skeleton-${i}`} className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 animate-pulse shadow-lg flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" />
                  <div className="h-2 w-16 bg-slate-100 rounded-md animate-pulse" />
                  <div className="h-5 w-20 bg-slate-100 rounded-lg animate-pulse mt-2" />
                </div>
                <div className="flex gap-1">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 animate-pulse" />
                  <div className="w-10 h-10 rounded-xl bg-slate-50 animate-pulse" />
                </div>
              </div>
            ))
          ) : (
            members.map((m: any) => {
              const colorIndex = m.name.charCodeAt(0) % colors.length;
              return (
                <div key={m.id} className="p-6 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                  <div className={`w-12 h-12 rounded-2xl ${colors[colorIndex]} flex items-center justify-center text-white text-base font-black shadow-lg flex-shrink-0 overflow-hidden`}>
                    {m.avatar_url ? (
                      <img src={m.avatar_url} alt={m.name} className="w-full h-full object-cover" />
                    ) : (
                      m.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-slate-800 truncate tracking-tight">{m.id === user?.id ? 'You' : m.name}</span>
                      {m.id === user?.id && (
                        <span className="text-[9px] px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 font-black flex-shrink-0 tracking-widest uppercase">YOU</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className={`w-1.5 h-1.5 rounded-full ${getStatusInfo(statuses[m.id] || m.status).bg}`} />
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        {getStatusInfo(statuses[m.id] || m.status).label}
                      </span>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-lg font-black uppercase tracking-widest mt-3 border ${m.role === 'tenant_admin'
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-100'
                      : 'bg-slate-50 text-slate-500 border-slate-100'
                      }`}>
                      {m.role === 'tenant_admin' && <Shield className="w-3 h-3" />}
                      {m.role.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {m.id !== user?.id && (
                      <button
                        onClick={() => onStartChat(m)}
                        className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 hover:bg-white border border-slate-100 transition-all"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => { setEditData(m); setIsEditModalOpen(true); }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-white border border-slate-100 transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(m.id)}
                      disabled={m.id === user?.id}
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-white border border-slate-100 transition-all disabled:opacity-20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {members.length === 0 && !isLoading && (
          <div className="p-20 text-center bg-slate-50/50">
            <div className="w-20 h-20 rounded-[2.5rem] bg-white border border-slate-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Users className="w-8 h-8 text-slate-200" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">No members found</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto font-medium">Invite your first team member to start collaborating in this workspace.</p>
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="mt-8 text-sm font-black text-indigo-600 hover:text-indigo-700 transition-colors uppercase tracking-widest underline underline-offset-8 decoration-indigo-200"
            >
              Send Invitation Now
            </button>
          </div>
        )}

        {/* Pagination Footer */}
        {members.length > 0 && (
          <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
              Showing <span className="text-slate-800">{(currentPage - 1) * 10 + 1} - {Math.min(currentPage * 10, total)}</span> of <span className="text-slate-800">{total}</span> members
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
                          className={`w-10 h-10 rounded-xl text-[11px] font-black transition-all ${currentPage === p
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
