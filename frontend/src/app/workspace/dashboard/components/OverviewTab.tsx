import React, { useMemo } from 'react';
import { Video, UserPlus, Edit2, Trash2, Users, Calendar, Zap, BarChart3, ArrowRight, Clock, Circle, ArrowUpRight, Phone } from 'lucide-react';
import { StatCard } from './Shared';

interface OverviewTabProps {
  members: any[];
  meetings: any[];
  currentPlanName: string;
  setIsScheduleModalOpen: (val: boolean) => void;
  setCreatedMeetingId: (val: string) => void;
  setIsInviteModalOpen: (val: boolean) => void;
  setActiveTab: (tab: any) => void;
  setEditData: (data: any) => void;
  setIsEditModalOpen: (val: boolean) => void;
  handleDelete: (id: string) => void;
  setIsJoinModalOpen: (val: boolean) => void;
  currentUserId?: string;
  role?: string;
  router: any;
  isLoading?: boolean;
  onStartAudioCall?: (member: any) => void;
  onQuickCall?: () => void;
}

export default function OverviewTab({
  members,
  meetings,
  currentPlanName,
  setIsScheduleModalOpen,
  setCreatedMeetingId,
  setIsInviteModalOpen,
  setActiveTab,
  setEditData,
  setIsEditModalOpen,
  handleDelete,
  setIsJoinModalOpen,
  currentUserId,
  role,
  router,
  isLoading,
  onStartAudioCall,
  onQuickCall
}: OverviewTabProps) {
  const liveMeetings = meetings.filter(m => m.status === 'live').length;

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      {/* Header with gradient text */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent tracking-tight">
            Workspace Overview
          </h1>
          <p className="text-slate-500 mt-2 text-sm hidden sm:block font-medium">Manage your team, track usage, and configure meeting settings.</p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-3">
          <button
            onClick={() => { setIsScheduleModalOpen(true); setCreatedMeetingId(''); }}
            className="group flex-1 sm:flex-none flex items-center justify-center gap-2.5 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3.5 rounded-2xl text-sm font-black shadow-xl shadow-indigo-600/20 transition-all active:scale-[0.98]"
          >
            <Video className="w-4.5 h-4.5" />
            <span>Create</span>
          </button>
          <button
            onClick={() => setIsJoinModalOpen(true)}
            className="group flex-1 sm:flex-none flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3.5 rounded-2xl text-sm font-black shadow-xl shadow-blue-600/20 transition-all active:scale-[0.98]"
          >
            <ArrowUpRight className="w-4.5 h-4.5" />
            <span>Join</span>
          </button>
          {role === 'tenant_admin' && (
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="group flex-1 sm:flex-none flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-800 px-6 py-3.5 rounded-2xl text-sm font-black border border-slate-200 shadow-sm transition-all active:scale-[0.98]"
            >
              <UserPlus className="w-4.5 h-4.5 text-indigo-600" />
              <span>Invite</span>
            </button>
          )}
          <button
            onClick={onQuickCall}
            className="group flex-1 sm:flex-none flex items-center justify-center gap-2.5 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-2xl text-sm font-black shadow-xl shadow-slate-900/10 transition-all active:scale-[0.98] hover:ring-4 hover:ring-slate-900/5"
          >
            <div className="relative">
              <Phone className="w-4.5 h-4.5 text-blue-400 group-hover:rotate-12 transition-transform" />
            </div>
            <span>Quick Call</span>
          </button>
        </div>
      </div>

      {/* Stat Cards - Only for Admins */}
      {role === 'tenant_admin' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={`stat-skeleton-${i}`} className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3">
                <div className="h-3 w-20 bg-slate-100 rounded-md animate-pulse" />
                <div className="h-8 w-16 bg-slate-100 rounded-md animate-pulse" />
                <div className="h-4 w-24 bg-slate-100 rounded-full animate-pulse" />
              </div>
            ))
          ) : (
            <>
              <StatCard
                label="Total Members"
                value={members.length.toString()}
                change="/ 50 Limit"
                icon={<Users className="w-5 h-5" />}
              />
              <StatCard
                label="Total Meetings"
                value={meetings.length.toString()}
                change="Lifetime history"
                color="text-indigo-600"
                icon={<Calendar className="w-5 h-5" />}
              />
              <StatCard
                label="Live Sessions"
                value={liveMeetings.toString()}
                change={liveMeetings > 0 ? 'Active now' : 'No active sessions'}
                color={liveMeetings > 0 ? 'text-emerald-600' : 'text-slate-400'}
                icon={<Zap className="w-5 h-5" />}
              />
              <StatCard
                label="Current Plan"
                value={currentPlanName.toUpperCase()}
                change="Active"
                color="text-blue-600"
                icon={<BarChart3 className="w-5 h-5" />}
              />
            </>
          )}
        </div>
      )}

      {/* Activity + Members Grid */}
      <div className={`grid grid-cols-1 ${role === 'member' ? 'lg:grid-cols-1' : 'lg:grid-cols-12'} gap-6 sm:gap-8`}>
        {/* Meeting Activity Panel - Hidden for regular members */}
        {role !== 'member' && (
          <div className="lg:col-span-7 bg-white border border-slate-200 shadow-[0_8px_30px_rgba(0,0,0,0.02)] rounded-[2.5rem] p-8 flex flex-col">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 text-xl tracking-tight">Meeting Activity</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Usage Metrics</p>
                </div>
              </div>
              {meetings.length > 0 && (
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">{meetings.length} total</span>
              )}
            </div>

            {isLoading ? (
              <div className="flex-1 space-y-8 animate-pulse">
                <div className="h-4 w-full bg-slate-100 rounded-full" />
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-20 bg-slate-100 rounded-3xl" />
                  <div className="h-20 bg-slate-100 rounded-3xl" />
                </div>
                <div className="space-y-3">
                  <div className="h-3 w-24 bg-slate-100 rounded-md" />
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={`meeting-skeleton-${i}`} className="h-14 bg-slate-50 rounded-2xl" />
                  ))}
                </div>
              </div>
            ) : meetings.length === 0 ? (
              <div className="flex-1 min-h-[300px] flex flex-col items-center justify-center border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50/50">
                <div className="w-16 h-16 rounded-[2rem] bg-white border border-slate-100 flex items-center justify-center mb-5 shadow-sm">
                  <BarChart3 className="w-7 h-7 text-slate-300" />
                </div>
                <p className="text-slate-500 font-bold">Dashboard metrics will populate</p>
                <p className="text-slate-400 text-xs mt-1 font-medium">after your first session.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-8 flex-1">
                {/* Status Breakdown Bar */}
                <MeetingStatusBar meetings={meetings} />

                {/* Quick Metrics */}
                <MeetingQuickMetrics meetings={meetings} />

                {/* Recent Meetings Timeline */}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-4 px-1">
                    <p className="text-[11px] text-slate-400 font-black uppercase tracking-[0.15em]">Recent Sessions</p>
                    <button onClick={() => setActiveTab('history')} className="text-[11px] text-indigo-600 font-black hover:text-indigo-700 transition-colors uppercase tracking-widest">Full History →</button>
                  </div>
                  <div className="space-y-1.5 max-h-[250px] overflow-y-auto custom-scrollbar pr-2">
                    {meetings.slice(0, 6).map((m: any) => (
                      <RecentMeetingRow key={m.id} meeting={m} onJoin={(id) => router.push(`/meeting?id=${id}`)} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Recent Members Panel */}
        <div className={`${role === 'member' ? 'lg:col-span-1' : 'lg:col-span-5'} bg-white border border-slate-200 shadow-[0_8px_30px_rgba(0,0,0,0.02)] rounded-[2.5rem] p-8 flex flex-col`}>
          <div className="flex items-center gap-4 mb-8">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-xl tracking-tight">
                {role === 'tenant_admin' ? 'Recent Members' : 'Team Directory'}
              </h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Directory</p>
            </div>
          </div>
          <div className="space-y-2 flex-1 overflow-y-auto custom-scrollbar pr-2 max-h-[400px]">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={`member-skeleton-${i}`} className="flex items-center gap-4 p-3 border border-transparent">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 animate-pulse shadow-sm" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" />
                    <div className="h-3 w-32 bg-slate-100 rounded-md animate-pulse" />
                  </div>
                </div>
              ))
            ) : (role === 'tenant_admin' ? members.slice(0, 5) : members).map((m: any) => (
              <MemberItem
                key={m.id}
                id={m.id}
                name={m.name}
                role={m.role}
                email={m.email}
                avatar_url={m.avatar_url}
                onEdit={() => {
                  setEditData(m);
                  setIsEditModalOpen(true);
                }}
                onDelete={() => handleDelete(m.id)}
                isAdmin={role === 'tenant_admin'}
                onCall={() => onStartAudioCall?.(m)}
                currentUserId={currentUserId}
              />
            ))}
            {members.length === 0 && !isLoading && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-14 h-14 rounded-[2rem] bg-slate-50 flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-slate-200" />
                </div>
                <p className="text-sm text-slate-400 font-bold">No members found.</p>
              </div>
            )}
          </div>
          {role === 'tenant_admin' && (
            <button
              onClick={() => setActiveTab('members')}
              className="group mt-8 w-full py-3.5 border border-slate-100 bg-slate-50 hover:bg-white hover:border-slate-200 rounded-2xl text-sm text-slate-500 hover:text-slate-800 font-black transition-all flex items-center justify-center gap-2.5 shadow-sm"
            >
              View All Directory ({members.length})
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MemberItem({ id, name, role, email, onEdit, onDelete, isAdmin, onCall, currentUserId, avatar_url }: { id: string, name: string, role: string, email: string, onEdit: () => void, onDelete: () => void, isAdmin: boolean, onCall: () => void, currentUserId?: string, avatar_url?: string }) {
  const colors = ['bg-blue-600', 'bg-indigo-600', 'bg-purple-600', 'bg-pink-600', 'bg-emerald-600', 'bg-amber-600'];
  const colorIndex = name.charCodeAt(0) % colors.length;

  return (
    <div className="group flex items-center gap-3 sm:gap-4 p-2 sm:p-3 rounded-2xl hover:bg-slate-50 transition-all duration-300 border border-transparent hover:border-slate-100">
      <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl ${colors[colorIndex]} flex items-center justify-center text-white text-xs sm:text-sm font-black shadow-md shrink-0 overflow-hidden`}>
        {avatar_url ? (
          <img src={avatar_url} alt={name} className="w-full h-full object-cover" />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </div>
      <div className="flex-1 overflow-hidden min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-black text-slate-800 truncate tracking-tight">
            {id === currentUserId ? 'You' : name}
          </h4>
          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-all duration-300">
            {(isAdmin || id !== currentUserId) && (
              <button onClick={onCall} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-white border border-transparent hover:border-slate-100 shadow-sm transition-all">
                <Phone className="w-3 h-3" />
              </button>
            )}
            {isAdmin && (
              <>
                <button onClick={onEdit} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-100 shadow-sm transition-all">
                  <Edit2 className="w-3 h-3" />
                </button>
                <button onClick={onDelete} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-white border border-transparent hover:border-slate-100 shadow-sm transition-all">
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mt-0.5">
          <span className={`text-[8px] sm:text-[9px] px-1.5 sm:px-2 py-0.5 rounded-lg font-black uppercase whitespace-nowrap tracking-widest border w-fit ${role === 'tenant_admin' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-slate-50 text-slate-500 border-slate-100'
            }`}>
            {role.replace('_', ' ')}
          </span>
          <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">{email}</span>
        </div>
      </div>
    </div>
  );
}

/* ── Meeting Activity Sub-Components ── */

function MeetingStatusBar({ meetings }: { meetings: any[] }) {
  const live = meetings.filter(m => m.status === 'live').length;
  const scheduled = meetings.filter(m => m.status === 'scheduled').length;
  const ended = meetings.filter(m => m.status === 'ended').length;
  const total = meetings.length || 1;

  const segments = [
    { label: 'Live', count: live, color: 'bg-emerald-500', textColor: 'text-emerald-600', dotColor: 'bg-emerald-500' },
    { label: 'Scheduled', count: scheduled, color: 'bg-indigo-500', textColor: 'text-indigo-600', dotColor: 'bg-indigo-500' },
    { label: 'Ended', count: ended, color: 'bg-slate-300', textColor: 'text-slate-500', dotColor: 'bg-slate-400' },
  ];

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-slate-400 font-black uppercase tracking-[0.15em] px-1">Room Status Breakdown</p>
      {/* Bar */}
      <div className="h-4 bg-slate-50 rounded-full overflow-hidden flex border border-slate-100">
        {segments.map(seg => seg.count > 0 && (
          <div
            key={seg.label}
            className={`${seg.color} h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full shadow-inner`}
            style={{ width: `${(seg.count / total) * 100}%` }}
          />
        ))}
      </div>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 px-1">
        {segments.map(seg => (
          <div key={seg.label} className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${seg.dotColor} shadow-sm`} />
            <span className={`text-[12px] font-black ${seg.textColor}`}>{seg.count} {seg.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MeetingQuickMetrics({ meetings }: { meetings: any[] }) {
  const totalMins = meetings.reduce((acc, m) => {
    const start = new Date(m.start_time || m.startTime).getTime();
    const end = new Date(m.end_time || m.endTime).getTime();
    return acc + Math.max(0, Math.round((end - start) / 60000));
  }, 0);
  const avgMins = meetings.length > 0 ? Math.round(totalMins / meetings.length) : 0;

  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  return (
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="flex-1 flex items-center gap-4 px-5 py-4 rounded-3xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-md hover:border-slate-200 group">
        <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform">
          <Clock className="w-5 h-5 text-indigo-600" />
        </div>
        <div>
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.1em]">Total Duration</p>
          <p className="text-base font-black text-slate-800">{hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`}</p>
        </div>
      </div>
      <div className="flex-1 flex items-center gap-4 px-5 py-4 rounded-3xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-md hover:border-slate-200 group">
        <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform">
          <BarChart3 className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.1em]">Avg. Length</p>
          <p className="text-base font-black text-slate-800">{avgMins} mins</p>
        </div>
      </div>
    </div>
  );
}

function RecentMeetingRow({ meeting, onJoin }: { meeting: any, onJoin: (id: string) => void }) {
  const startDate = new Date(meeting.start_time || meeting.startTime);
  const now = new Date();
  const diffMs = now.getTime() - startDate.getTime();
  const diffMins = Math.round(diffMs / 60000);

  let timeAgo: string;
  if (diffMins < 1) timeAgo = 'Now';
  else if (diffMins < 60) timeAgo = `${diffMins}m`;
  else if (diffMins < 1440) timeAgo = `${Math.floor(diffMins / 60)}h`;
  else timeAgo = `${Math.floor(diffMins / 1440)}d`;

  const statusConfig: Record<string, { bg: string, text: string, dot: string }> = {
    live: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-100', text: 'text-emerald-600', dot: 'bg-emerald-500 animate-pulse' },
    scheduled: { bg: 'bg-indigo-50 text-indigo-600 border-indigo-100', text: 'text-indigo-600', dot: 'bg-indigo-500' },
    ended: { bg: 'bg-slate-50 text-slate-500 border-slate-100', text: 'text-slate-500', dot: 'bg-slate-300' },
  };
  const st = statusConfig[meeting.status] || statusConfig.ended;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-4 py-4 sm:py-3 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-center flex-shrink-0 group-hover:border-indigo-100 transition-colors">
          <Video className="w-4 h-4 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-slate-800 font-black truncate tracking-tight">{meeting.title}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{startDate.toLocaleDateString()}</p>
            <span className="w-1 h-1 bg-slate-200 rounded-full" />
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
        <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border ${st.bg}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
          {meeting.status}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-400 font-black w-10 text-right uppercase tracking-tighter">{timeAgo}</span>
          {meeting.status !== 'ended' && (
            <button
              onClick={() => onJoin(meeting.id)}
              className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/20 hover:scale-110 active:scale-95 transition-all"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
