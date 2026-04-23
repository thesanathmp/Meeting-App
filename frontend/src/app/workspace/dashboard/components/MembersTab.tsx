import React from 'react';
import { UserPlus, Edit2, Trash2, Shield, Users } from 'lucide-react';

interface MembersTabProps {
  members: any[];
  user: any;
  setIsInviteModalOpen: (val: boolean) => void;
  setEditData: (data: any) => void;
  setIsEditModalOpen: (val: boolean) => void;
  handleDelete: (id: string) => void;
}

export default function MembersTab({
  members,
  user,
  setIsInviteModalOpen,
  setEditData,
  setIsEditModalOpen,
  handleDelete
}: MembersTabProps) {
  const colors = ['bg-blue-600', 'bg-indigo-600', 'bg-purple-600', 'bg-pink-600', 'bg-emerald-600', 'bg-amber-600', 'bg-cyan-600', 'bg-rose-600'];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tight">
            Team Members
          </h1>
          <p className="text-slate-500 mt-1 text-sm hidden sm:block">Manage all users within your workspace.</p>
        </div>
        <button
          onClick={() => setIsInviteModalOpen(true)}
          className="group flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          Invite Member
        </button>
      </div>

      <div className="bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 rounded-2xl overflow-hidden">
        {/* Desktop Table */}
        <table className="w-full text-left border-collapse hidden md:table">
          <thead>
            <tr className="border-b border-slate-800/80">
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Member</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Role</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {members.map((m: any) => {
              const colorIndex = m.name.charCodeAt(0) % colors.length;
              return (
                <tr key={m.id} className="group hover:bg-white/[0.02] transition-colors duration-200">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl ${colors[colorIndex]} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{m.name}</span>
                        {m.id === user?.id && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-bold">YOU</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400 font-mono text-[13px]">{m.email}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide ${
                      m.role === 'tenant_admin'
                        ? 'bg-gradient-to-r from-blue-600/20 to-indigo-600/20 text-blue-400 border border-blue-500/20'
                        : 'bg-slate-800/80 text-slate-400'
                    }`}>
                      {m.role === 'tenant_admin' && <Shield className="w-3 h-3" />}
                      {m.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        onClick={() => { setEditData(m); setIsEditModalOpen(true); }}
                        className="p-2 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(m.id)}
                        disabled={m.id === user?.id}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-all disabled:opacity-20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Mobile Card Layout */}
        <div className="md:hidden divide-y divide-slate-800/50">
          {members.map((m: any) => {
            const colorIndex = m.name.charCodeAt(0) % colors.length;
            return (
              <div key={m.id} className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${colors[colorIndex]} flex items-center justify-center text-white text-sm font-bold shadow-sm flex-shrink-0`}>
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white truncate">{m.name}</span>
                    {m.id === user?.id && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-bold flex-shrink-0">YOU</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{m.email}</p>
                  <span className={`inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wide mt-1.5 ${
                    m.role === 'tenant_admin'
                      ? 'bg-blue-600/20 text-blue-400'
                      : 'bg-slate-800/80 text-slate-400'
                  }`}>
                    {m.role === 'tenant_admin' && <Shield className="w-2.5 h-2.5" />}
                    {m.role.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => { setEditData(m); setIsEditModalOpen(true); }}
                    className="p-2 rounded-lg text-slate-500 hover:text-blue-400 transition-all"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(m.id)}
                    disabled={m.id === user?.id}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-400 transition-all disabled:opacity-20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {members.length === 0 && (
          <div className="p-12 sm:p-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/60 flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-slate-600" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No members yet</h3>
            <p className="text-slate-500 text-sm italic">Invite your first team member to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
