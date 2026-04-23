import React, { useMemo } from 'react';
import { Video, UserPlus, Edit2, Trash2, Users, Calendar, Zap, BarChart3, ArrowRight, Clock, Circle } from 'lucide-react';
import { StatCard } from './Shared';

interface OverviewTabProps {
  members: any[];
  meetings: any[];
  currentPlanName: string;
  setIsScheduleModalOpen: (val: boolean) => void;
  setCreatedMeetingId: (val: string) => void;
  setScheduleMessage: (val: string) => void;
  setIsInviteModalOpen: (val: boolean) => void;
  setActiveTab: (tab: any) => void;
  setEditData: (data: any) => void;
  setIsEditModalOpen: (val: boolean) => void;
  handleDelete: (id: string) => void;
  currentUserId?: string;
}

export default function OverviewTab({
  members,
  meetings,
  currentPlanName,
  setIsScheduleModalOpen,
  setCreatedMeetingId,
  setScheduleMessage,
  setIsInviteModalOpen,
  setActiveTab,
  setEditData,
  setIsEditModalOpen,
  handleDelete,
  currentUserId
}: OverviewTabProps) {
  const liveMeetings = meetings.filter(m => m.status === 'live').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header with gradient text */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tight">
            Workspace Overview
          </h1>
          <p className="text-slate-500 mt-1 text-sm hidden sm:block">Manage your team, track usage, and configure meeting settings.</p>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button
            onClick={() => { setIsScheduleModalOpen(true); setCreatedMeetingId(''); setScheduleMessage(''); }}
            className="group flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all active:scale-95"
          >
            <Video className="w-4 h-4" />
            <span className="hidden xs:inline">Schedule</span> Meeting
          </button>
          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="group flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white/[0.1] backdrop-blur-sm text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold border border-white/10 hover:border-white/20 transition-all active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            Invite
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total Members"
          value={members.length.toString()}
          change="/ 50 Limit"
          icon={<Users className="w-4 h-4" />}
        />
        <StatCard
          label="Total Meetings"
          value={meetings.length.toString()}
          change="Lifetime history"
          color="text-emerald-400"
          icon={<Calendar className="w-4 h-4" />}
        />
        <StatCard
          label="Live Sessions"
          value={liveMeetings.toString()}
          change={liveMeetings > 0 ? '● Active now' : 'No active sessions'}
          color={liveMeetings > 0 ? 'text-green-400' : 'text-slate-500'}
          icon={<Zap className="w-4 h-4" />}
        />
        <StatCard
          label="Current Plan"
          value={currentPlanName.toUpperCase()}
          change="Active"
          color="text-indigo-400"
          icon={<BarChart3 className="w-4 h-4" />}
        />
      </div>

      {/* Activity + Members Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Meeting Activity Panel */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/15 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
              </div>
              <h3 className="font-bold text-white text-lg">Meeting Activity</h3>
            </div>
            {meetings.length > 0 && (
              <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">{meetings.length} total</span>
            )}
          </div>

          {meetings.length === 0 ? (
            <div className="flex-1 min-h-[250px] flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
              <div className="w-14 h-14 rounded-2xl bg-slate-800/60 flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-slate-600" />
              </div>
              <p className="text-slate-500 text-sm font-medium">Dashboard metrics will populate</p>
              <p className="text-slate-600 text-xs mt-1">after your first meeting.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-5 flex-1">
              {/* Status Breakdown Bar */}
              <MeetingStatusBar meetings={meetings} />

              {/* Quick Metrics */}
              <MeetingQuickMetrics meetings={meetings} />

              {/* Recent Meetings Timeline */}
              <div className="flex-1">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">Recent Sessions</p>
                <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
                  {meetings.slice(0, 6).map((m: any) => (
                    <RecentMeetingRow key={m.id} meeting={m} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent Members Panel */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-blue-600/15 flex items-center justify-center">
              <Users className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="font-bold text-white text-lg">Recent Members</h3>
          </div>
          <div className="space-y-3 flex-1">
            {members.slice(0, 5).map((m: any) => (
              <MemberItem
                key={m.id}
                id={m.id}
                name={m.name}
                role={m.role}
                email={m.email}
                onEdit={() => {
                  setEditData(m);
                  setIsEditModalOpen(true);
                }}
                onDelete={() => handleDelete(m.id)}
              />
            ))}
            {members.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-10 h-10 rounded-xl bg-slate-800/60 flex items-center justify-center mb-3">
                  <Users className="w-5 h-5 text-slate-600" />
                </div>
                <p className="text-sm text-slate-500">No members found.</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setActiveTab('members')}
            className="group mt-6 w-full py-2.5 border border-slate-800 hover:border-slate-700 hover:bg-white/[0.02] rounded-xl text-sm text-slate-400 hover:text-white font-medium transition-all flex items-center justify-center gap-2"
          >
            View All Directory ({members.length})
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MemberItem({ id, name, role, email, onEdit, onDelete }: { id: string, name: string, role: string, email: string, onEdit: () => void, onDelete: () => void }) {
  const colors = ['bg-blue-600', 'bg-indigo-600', 'bg-purple-600', 'bg-pink-600', 'bg-emerald-600', 'bg-amber-600'];
  const colorIndex = name.charCodeAt(0) % colors.length;

  return (
    <div className="group flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-white/[0.03] transition-all duration-200">
      <div className={`w-9 h-9 rounded-xl ${colors[colorIndex]} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
        {name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 overflow-hidden min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium text-white truncate">{name}</h4>
          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button onClick={onEdit} className="p-1 rounded-md text-slate-500 hover:text-blue-400 hover:bg-blue-400/10 transition-all">
              <Edit2 className="w-3 h-3" />
            </button>
            <button onClick={onDelete} className="p-1 rounded-md text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition-all">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wide ${
            role === 'tenant_admin' ? 'bg-blue-500/15 text-blue-400' : 'bg-slate-800 text-slate-400'
          }`}>
            {role.replace('_', ' ')}
          </span>
          <span className="text-[11px] text-slate-600 truncate">{email}</span>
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
    { label: 'Live', count: live, color: 'bg-emerald-500', textColor: 'text-emerald-400', dotColor: 'bg-emerald-400' },
    { label: 'Scheduled', count: scheduled, color: 'bg-blue-500', textColor: 'text-blue-400', dotColor: 'bg-blue-400' },
    { label: 'Ended', count: ended, color: 'bg-slate-600', textColor: 'text-slate-400', dotColor: 'bg-slate-500' },
  ];

  return (
    <div className="space-y-3">
      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Status Breakdown</p>
      {/* Bar */}
      <div className="h-3 bg-slate-800 rounded-full overflow-hidden flex">
        {segments.map(seg => seg.count > 0 && (
          <div
            key={seg.label}
            className={`${seg.color} h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full`}
            style={{ width: `${(seg.count / total) * 100}%` }}
          />
        ))}
      </div>
      {/* Legend */}
      <div className="flex items-center gap-5">
        {segments.map(seg => (
          <div key={seg.label} className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${seg.dotColor}`} />
            <span className={`text-[11px] font-medium ${seg.textColor}`}>{seg.count} {seg.label}</span>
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
    <div className="flex gap-3">
      <div className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.05]">
        <div className="w-8 h-8 rounded-lg bg-indigo-600/15 flex items-center justify-center flex-shrink-0">
          <Clock className="w-4 h-4 text-indigo-400" />
        </div>
        <div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total Duration</p>
          <p className="text-sm font-bold text-white">{hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`}</p>
        </div>
      </div>
      <div className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.05]">
        <div className="w-8 h-8 rounded-lg bg-blue-600/15 flex items-center justify-center flex-shrink-0">
          <BarChart3 className="w-4 h-4 text-blue-400" />
        </div>
        <div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Avg. Length</p>
          <p className="text-sm font-bold text-white">{avgMins} mins</p>
        </div>
      </div>
    </div>
  );
}

function RecentMeetingRow({ meeting }: { meeting: any }) {
  const startDate = new Date(meeting.start_time || meeting.startTime);
  const now = new Date();
  const diffMs = now.getTime() - startDate.getTime();
  const diffMins = Math.round(diffMs / 60000);

  let timeAgo: string;
  if (diffMins < 1) timeAgo = 'Just now';
  else if (diffMins < 60) timeAgo = `${diffMins}m ago`;
  else if (diffMins < 1440) timeAgo = `${Math.floor(diffMins / 60)}h ago`;
  else timeAgo = `${Math.floor(diffMins / 1440)}d ago`;

  const statusConfig: Record<string, { bg: string, text: string, dot: string }> = {
    live: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400 animate-pulse' },
    scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400' },
    ended: { bg: 'bg-slate-800/80', text: 'text-slate-500', dot: 'bg-slate-500' },
  };
  const st = statusConfig[meeting.status] || statusConfig.ended;

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.02] transition-colors group">
      <div className="w-8 h-8 rounded-lg bg-indigo-600/10 flex items-center justify-center flex-shrink-0">
        <Video className="w-3.5 h-3.5 text-indigo-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white font-medium truncate">{meeting.title}</p>
        <p className="text-[10px] text-slate-600 mt-0.5">{startDate.toLocaleDateString()} · {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md ${st.bg} ${st.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
          {meeting.status}
        </span>
        <span className="text-[10px] text-slate-600 font-mono w-12 text-right">{timeAgo}</span>
      </div>
    </div>
  );
}
