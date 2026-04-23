'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { authenticatedFetch } from '@/lib/api';
import { toast } from 'sonner';
import {
  Users,
  Video,
  LayoutDashboard,
  Settings,
  Search,
  Bell,
  CreditCard,
  Building,
  MessageSquare,
  Film,
  Hash,
  Menu,
  X
} from 'lucide-react';

// Components
import { NavItem } from './components/Shared';
import OverviewTab from './components/OverviewTab';
import MembersTab from './components/MembersTab';
import HistoryTab from './components/HistoryTab';
import RecordingsTab from './components/RecordingsTab';
import BillingTab from './components/BillingTab';
import ChatTab from './components/ChatTab';

export default function TenantAdminDashboard() {
  const { user, isAuthenticated, logout, token } = useAuthStore();
  const router = useRouter();
  const [isHydrated, setIsHydrated] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteData, setInviteData] = useState({ name: '', email_username: '', password: '', role: 'member' });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [isEditLoading, setIsEditLoading] = useState(false);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleData, setScheduleData] = useState({ title: '', durationMinutes: 60, type: 'instant', startTime: '' });
  const [isScheduleLoading, setIsScheduleLoading] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState('');
  const [createdMeetingId, setCreatedMeetingId] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'history' | 'recordings' | 'billing' | 'settings' | 'chat'>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Chat State
  const [channels, setChannels] = useState<any[]>([]);
  const [activeChannel, setActiveChannel] = useState<any>(null);
  const [channelMessages, setChannelMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [isCreateChannelModalOpen, setIsCreateChannelModalOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [isEditMeetingModalOpen, setIsEditMeetingModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<any>(null);
  const [isDeleteMeetingLoading, setIsDeleteMeetingLoading] = useState<string | null>(null);
  const [currentPlanName, setCurrentPlanName] = useState('free'); // Default fallback
  const [tenantInfo, setTenantInfo] = useState<any>(null);

  // Recordings State
  const [recordings, setRecordings] = useState<any[]>([]);
  const [isRecordingsLoading, setIsRecordingsLoading] = useState(false);
  const [isDeletingRecording, setIsDeletingRecording] = useState<string | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<any>(null);

  const hasHydrated = useAuthStore(state => state.hasHydrated);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated && hasHydrated && (!isAuthenticated || user?.role !== 'tenant_admin')) {
      router.push('/');
    }
  }, [isAuthenticated, user, router, isHydrated, hasHydrated]);

  useEffect(() => {
    if (isHydrated && hasHydrated && isAuthenticated && token) {
      fetchPlans();
      fetchMeetings();
      fetchTenantInfo();
    }
  }, [isHydrated, hasHydrated, isAuthenticated, token]);

  // Refresh data when switching tabs to ensure accuracy
  useEffect(() => {
    if (!isAuthenticated || !token) return;

    if (activeTab === 'history' || activeTab === 'overview') {
      fetchMeetings();
    } else if (activeTab === 'recordings') {
      fetchRecordings();
    } else if (activeTab === 'members') {
      fetchMembers();
    } else if (activeTab === 'chat') {
      fetchChannels();
    } else if (activeTab === 'billing') {
      fetchTenantInfo();
      fetchPlans();
    }
  }, [activeTab, isAuthenticated, token]);

  const fetchChannels = async () => {
    setIsChatLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setChannels(data.data);
        if (data.data.length > 0 && !activeChannel) {
          setActiveChannel(data.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch channels:', err);
    } finally {
      setIsChatLoading(false);
    }
  };

  const fetchChannelMessages = async (channelId: string) => {
    setIsMessagesLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels/${channelId}/messages?limit=50`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setChannelMessages(data.data.reverse());
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setIsMessagesLoading(false);
    }
  };

  useEffect(() => {
    if (activeChannel) {
      fetchChannelMessages(activeChannel.id);
    }
  }, [activeChannel]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeChannel) return;

    const content = chatInput;
    setChatInput('');

    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/messages`, {
        method: 'POST',
        body: JSON.stringify({
          channel_id: activeChannel.id,
          content,
          type: 'text'
        })
      });
      if (res?.ok) {
        fetchChannelMessages(activeChannel.id);
      }
    } catch (err) {
      toast.error('Failed to send message');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    setIsCreatingChannel(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels`, {
        method: 'POST',
        body: JSON.stringify({
          name: newChannelName,
          type: 'tenant_wide'
        })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success(`Channel #${newChannelName} created!`);
        setIsCreateChannelModalOpen(false);
        setNewChannelName('');
        fetchChannels();
      } else {
        toast.error(data.message || 'Failed to create channel');
      }
    } catch (err) {
      toast.error('API Error during channel creation');
    } finally {
      setIsCreatingChannel(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`);
      const data = await res.json();
      if (data.success) {
        setPlans(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch plans:', err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setMembers(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch members:', err);
    }
  };

  const fetchTenantInfo = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/me`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setTenantInfo(data.data);
        setCurrentPlanName(data.data.plan_name?.toLowerCase() || 'free');
      }
    } catch (err) {
      console.error('Failed to fetch tenant info:', err);
    }
  };

  const fetchMeetings = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setMeetings(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    }
  };

  const fetchRecordings = async () => {
    setIsRecordingsLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/recordings`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setRecordings(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch recordings:', err);
    } finally {
      setIsRecordingsLoading(false);
    }
  };

  const handleDeleteRecording = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this recording?')) return;
    setIsDeletingRecording(id);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/recordings/${id}`, {
        method: 'DELETE'
      });
      if (res?.ok) {
        setRecordings(prev => prev.filter(r => r.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete recording:', err);
    } finally {
      setIsDeletingRecording(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '—';
    const mb = bytes / (1024 * 1024);
    return mb > 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(1)} MB`;
  };

  const formatDuration = (seconds: number) => {
    if (!seconds) return '—';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const handleDeleteMeeting = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this meeting and all its records?')) return;
    setIsDeleteMeetingLoading(id);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${id}`, {
        method: 'DELETE'
      });
      if (res?.ok) {
        setMeetings(prev => prev.filter(m => m.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete meeting:', err);
    } finally {
      setIsDeleteMeetingLoading(null);
    }
  };

  const handleGenerateGuestLink = async (meetingId: string) => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/guest-link`, {
        method: 'POST',
        body: JSON.stringify({ expires_in_hours: 24 })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success && data.data.token) {
        const link = `${window.location.origin}/sign-in?guest_token=${data.data.token}`;
        navigator.clipboard.writeText(link);
        toast.success('Guest link generated and copied to clipboard!');
      } else {
        toast.error(data.message || 'Failed to generate guest link');
      }
    } catch (err) {
      toast.error('Network error while generating link');
    }
  };

  const handleUpdateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeeting) return;
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${editingMeeting.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editingMeeting.title,
          description: editingMeeting.description
        })
      });
      if (res?.ok) {
        setIsEditMeetingModalOpen(false);
        fetchMeetings();
      }
    } catch (err) {
      console.error('Failed to update meeting:', err);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users`, {
        method: 'POST',
        body: JSON.stringify(inviteData),
      });
      if (!res) return;

      const data = await res.json();
      if (data.success) {
        setMessage('✅ Member added successfully!');
        setInviteData({ name: '', email_username: '', password: '', role: 'member' });
        fetchMembers(); // refresh
        setTimeout(() => setIsInviteModalOpen(false), 2000);
      } else {
        setMessage(`❌ ${data.message || 'Failed to add member'}`);
      }
    } catch (err) {
      setMessage('❌ Failed to connect to API');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users/${id}`, {
        method: 'DELETE',
      });
      if (!res) return;

      const data = await res.json();
      if (data.success) {
        fetchMembers();
      } else {
        alert(data.message || 'Failed to delete user');
      }
    } catch (e) {
      alert('Error deleting user');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editData) return;
    setIsEditLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users/${editData.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editData.name, role: editData.role })
      });
      if (!res) return;

      const data = await res.json();
      if (data.success) {
        setIsEditModalOpen(false);
        fetchMembers();
      } else {
        alert(data.message || 'Failed to update member');
      }
    } catch (err) {
      alert('Failed to connect to API');
    } finally {
      setIsEditLoading(false);
    }
  };

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsScheduleLoading(true);
    setScheduleMessage('');

    const startObj = scheduleData.type === 'scheduled' && scheduleData.startTime
      ? new Date(scheduleData.startTime)
      : new Date();

    const startTimeStr = startObj.toISOString();
    const endTimeStr = new Date(startObj.getTime() + scheduleData.durationMinutes * 60000).toISOString();

    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings`, {
        method: 'POST',
        body: JSON.stringify({
          title: scheduleData.title,
          start_time: startTimeStr,
          end_time: endTimeStr,
          participant_ids: members.map((m: any) => m.id),
          co_host_ids: []
        })
      });
      if (!res) return;

      const data = await res.json();
      if (data.success && data.data?.meeting?.id) {
        setCreatedMeetingId(data.data.meeting.id);
        setScheduleMessage(`✅ Meeting Room Created!`);
        fetchMeetings(); // Refresh history immediately
      } else {
        setScheduleMessage(`❌ ${data.message || 'Failed to schedule'}`);
      }
    } catch (err) {
      setScheduleMessage('❌ API Connection Error');
    } finally {
      setIsScheduleLoading(false);
    }
  };

  if (!isHydrated || !isAuthenticated || user?.role !== 'tenant_admin') return null;

  return (
    <div className="flex h-screen bg-slate-950 text-slate-300">
      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setIsMobileSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 border-r border-slate-800/80 bg-gradient-to-b from-slate-950 to-[#080c14] flex flex-col transition-transform duration-300 lg:translate-x-0 ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
              <Building className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight text-sm">Workspace</span>
              <p className="text-[9px] text-slate-500 font-mono uppercase tracking-widest">Dashboard</p>
            </div>
          </div>
          <button className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/[0.06] transition-all" onClick={() => setIsMobileSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {[
            { icon: <LayoutDashboard className="w-4 h-4" />, label: 'Overview', tab: 'overview' as const },
            { icon: <Users className="w-4 h-4" />, label: 'Team Members', tab: 'members' as const },
            { icon: <MessageSquare className="w-4 h-4" />, label: 'Team Chat', tab: 'chat' as const },
            { icon: <Video className="w-4 h-4" />, label: 'Meeting History', tab: 'history' as const },
            { icon: <Film className="w-4 h-4" />, label: 'Recordings', tab: 'recordings' as const },
            { icon: <CreditCard className="w-4 h-4" />, label: 'Billing & Plan', tab: 'billing' as const },
            { icon: <Settings className="w-4 h-4" />, label: 'Workspace Settings', tab: 'settings' as const },
          ].map(item => (
            <NavItem
              key={item.tab}
              icon={item.icon}
              label={item.label}
              active={activeTab === item.tab}
              onClick={() => { setActiveTab(item.tab); setIsMobileSidebarOpen(false); }}
            />
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            onClick={() => {
              logout();
              router.push('/sign-in');
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-400/5 transition-all text-sm font-medium"
          >
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#080c14] w-full min-w-0">
        <header className="h-14 lg:h-16 border-b border-slate-800/60 flex items-center justify-between px-4 lg:px-8 bg-slate-950/70 backdrop-blur-2xl flex-shrink-0">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all" onClick={() => setIsMobileSidebarOpen(true)}>
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative hidden sm:block w-48 lg:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl py-2 lg:py-2.5 pl-11 pr-4 text-sm text-white outline-none focus:border-blue-500/40 focus:bg-white/[0.05] transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-4">
            <button className="p-2 lg:p-2.5 rounded-xl text-slate-500 hover:text-white hover:bg-white/[0.04] transition-all relative">
              <Bell className="w-5 h-5" />
            </button>
            <div className="hidden sm:block h-8 w-[1px] bg-slate-800/60 mx-1" />
            <div className="flex items-center gap-2 lg:gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-white leading-tight">{user.name}</p>
                <p className="text-[9px] text-blue-400 font-mono tracking-widest uppercase">Workspace Admin</p>
              </div>
              <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-lg shadow-blue-600/20">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
          {activeTab === 'overview' ? (
            <OverviewTab
              members={members}
              meetings={meetings}
              currentPlanName={currentPlanName}
              setIsScheduleModalOpen={setIsScheduleModalOpen}
              setCreatedMeetingId={setCreatedMeetingId}
              setScheduleMessage={setScheduleMessage}
              setIsInviteModalOpen={setIsInviteModalOpen}
              setActiveTab={setActiveTab}
              setEditData={setEditData}
              setIsEditModalOpen={setIsEditModalOpen}
              handleDelete={handleDelete}
              currentUserId={user?.id}
            />
          ) : activeTab === 'members' ? (
            <MembersTab
              members={members}
              user={user}
              setIsInviteModalOpen={setIsInviteModalOpen}
              setEditData={setEditData}
              setIsEditModalOpen={setIsEditModalOpen}
              handleDelete={handleDelete}
            />
          ) : activeTab === 'chat' ? (
            <ChatTab
              channels={channels}
              activeChannel={activeChannel}
              setActiveChannel={setActiveChannel}
              setIsCreateChannelModalOpen={setIsCreateChannelModalOpen}
              channelMessages={channelMessages}
              user={user}
              members={members}
              isChatLoading={isChatLoading}
              isMessagesLoading={isMessagesLoading}
              chatInput={chatInput}
              setChatInput={setChatInput}
              handleSendMessage={handleSendMessage}
            />
          ) : activeTab === 'billing' ? (
            <BillingTab
              tenantInfo={tenantInfo}
              currentPlanName={currentPlanName}
              members={members}
              plans={plans}
              fetchTenantInfo={fetchTenantInfo}
              fetchPlans={fetchPlans}
            />
          ) : activeTab === 'history' ? (
            <HistoryTab
              meetings={meetings}
              fetchMeetings={fetchMeetings}
              handleGenerateGuestLink={handleGenerateGuestLink}
              setEditingMeeting={setEditingMeeting}
              setIsEditMeetingModalOpen={setIsEditMeetingModalOpen}
              handleDeleteMeeting={handleDeleteMeeting}
              isDeleteMeetingLoading={isDeleteMeetingLoading}
              router={router}
            />
          ) : activeTab === 'recordings' ? (
            <RecordingsTab
              recordings={recordings}
              isRecordingsLoading={isRecordingsLoading}
              fetchRecordings={fetchRecordings}
              formatDuration={formatDuration}
              formatFileSize={formatFileSize}
              setActiveVideo={setActiveVideo}
              setIsVideoModalOpen={setIsVideoModalOpen}
              handleDeleteRecording={handleDeleteRecording}
              isDeletingRecording={isDeletingRecording}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-5 py-20 animate-in fade-in duration-500">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-800/60 to-slate-900/60 border border-slate-800 flex items-center justify-center">
                <Settings className="w-8 h-8 text-slate-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Settings coming soon</h3>
                <p className="text-slate-500 max-w-xs mx-auto text-sm mt-1">Organization settings are currently under development.</p>
              </div>
              <button onClick={() => setActiveTab('overview')} className="text-blue-400 text-sm font-bold hover:text-blue-300 transition-colors">← Back to Overview</button>
            </div>
          )}
        </div>
      </main>

      {/* Invite Member Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl p-8 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setIsInviteModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/[0.06] transition-all"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-white mb-1">Invite to Workspace</h2>
            <p className="text-sm text-slate-500 mb-6">Create an account for a new team member.</p>

            <form onSubmit={handleInvite} className="space-y-4">
              <input type="text" placeholder="Full Name (e.g. Alice Smith)" required value={inviteData.name} onChange={e => setInviteData({ ...inviteData, name: e.target.value })} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-blue-500/40 outline-none transition-all" />

              <div className="flex gap-2">
                <input type="text" placeholder="username" required value={inviteData.email_username} onChange={e => setInviteData({ ...inviteData, email_username: e.target.value })} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-blue-500/40 outline-none transition-all" />
                <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-3.5 text-sm text-slate-500 flex items-center shrink-0 font-mono">
                  @workspace
                </div>
              </div>

              <input type="password" placeholder="Temporary Password" required value={inviteData.password} onChange={e => setInviteData({ ...inviteData, password: e.target.value })} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-blue-500/40 outline-none transition-all" />

              {message && <p className="text-xs font-mono text-blue-400 mt-2">{message}</p>}

              <button type="submit" disabled={isLoading} className="w-full py-3.5 mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 shadow-lg shadow-blue-600/20">
                {isLoading ? 'Creating Account...' : 'Add Team Member'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {isEditModalOpen && editData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl p-8 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/[0.06] transition-all"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-white mb-1">Edit Member Account</h2>
            <p className="text-sm text-slate-500 mb-6">Update team member details.</p>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest ml-1">Full Name</label>
                <input type="text" required value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-blue-500/40 outline-none transition-all" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest ml-1">Account Role</label>
                <select value={editData.role} onChange={e => setEditData({ ...editData, role: e.target.value })} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-blue-500/40 outline-none transition-all">
                  <option value="member">Member (View/Join Only)</option>
                  <option value="host">Host (Can create meetings)</option>
                  <option value="tenant_admin">Admin (Full Access)</option>
                </select>
              </div>

              <button type="submit" disabled={isEditLoading} className="w-full py-3.5 mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 shadow-lg shadow-blue-600/20">
                {isEditLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Meeting Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl p-8 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setIsScheduleModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/[0.06] transition-all"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-white mb-1">Create Meeting Room</h2>
            <p className="text-sm text-slate-500 mb-6">Initialize a new video call for your team.</p>

            <form onSubmit={handleScheduleMeeting} className="space-y-4">
              <input
                type="text"
                placeholder="Meeting Title (e.g. Design Sync)"
                required
                value={scheduleData.title}
                onChange={e => setScheduleData({ ...scheduleData, title: e.target.value })}
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-indigo-500/40 outline-none transition-all"
              />

              <div className="flex bg-white/[0.02] rounded-xl p-1 border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setScheduleData({ ...scheduleData, type: 'instant' })}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${scheduleData.type === 'instant' ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'}`}
                >
                  Instant
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleData({ ...scheduleData, type: 'scheduled' })}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${scheduleData.type === 'scheduled' ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'}`}
                >
                  Schedule
                </button>
              </div>

              {scheduleData.type === 'scheduled' && (
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest ml-1">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    required={scheduleData.type === 'scheduled'}
                    value={scheduleData.startTime}
                    onChange={e => setScheduleData({ ...scheduleData, startTime: e.target.value })}
                    className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-indigo-500/40 outline-none transition-all [color-scheme:dark]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest ml-1">Expected Duration (Minutes)</label>
                <input
                  type="number"
                  min="5"
                  required
                  value={scheduleData.durationMinutes}
                  onChange={e => setScheduleData({ ...scheduleData, durationMinutes: parseInt(e.target.value) || 60 })}
                  className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl p-3.5 text-sm text-white focus:border-indigo-500/40 outline-none transition-all"
                />
              </div>

              {scheduleMessage && <p className={`text-xs font-mono mt-2 ${createdMeetingId ? 'text-emerald-400' : 'text-indigo-400'}`}>{scheduleMessage}</p>}

              {createdMeetingId && (
                <div className="p-4 mt-4 border border-emerald-500/20 bg-emerald-500/5 rounded-xl">
                  <p className="text-xs text-emerald-400 font-bold mb-1">Meeting Link generated:</p>
                  <code className="text-xs text-slate-300 break-all select-all font-mono">/meeting/{createdMeetingId}</code>
                  <div className="flex gap-2 mt-3">
                    <button type="button" onClick={() => router.push(`/meeting/${createdMeetingId}`)} className="flex-1 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white rounded-xl py-2.5 text-sm font-bold transition-all shadow-lg shadow-emerald-600/20">
                      Join Room Now
                    </button>
                    <button type="button" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/meeting/${createdMeetingId}`); toast.success('Link copied!'); }} className="px-4 bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-white rounded-xl text-sm font-bold transition-all">
                      Copy
                    </button>
                  </div>
                </div>
              )}

              {!createdMeetingId && (
                <button type="submit" disabled={isScheduleLoading} className="w-full py-3.5 mt-4 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 shadow-lg shadow-indigo-600/20">
                  {isScheduleLoading ? 'Generating Link...' : 'Create & Get Link'}
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Edit Meeting Modal */}
      {isEditMeetingModalOpen && editingMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl p-8 w-full max-w-xl shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-[0.04] pointer-events-none">
              <Video className="w-40 h-40 text-white" />
            </div>

            <h2 className="text-2xl font-bold text-white mb-1">Edit Meeting</h2>
            <p className="text-slate-500 mb-8 text-sm">Update the session details for your organization.</p>

            <form onSubmit={handleUpdateMeeting} className="space-y-5 relative z-10">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Meeting Title</label>
                <input
                  type="text"
                  required
                  value={editingMeeting.title}
                  onChange={(e) => setEditingMeeting({ ...editingMeeting, title: e.target.value })}
                  className="w-full px-5 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white focus:border-blue-500/40 transition-all outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Description (Optional)</label>
                <textarea
                  rows={3}
                  value={editingMeeting.description || ''}
                  onChange={(e) => setEditingMeeting({ ...editingMeeting, description: e.target.value })}
                  className="w-full px-5 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white focus:border-blue-500/40 transition-all outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditMeetingModalOpen(false)}
                  className="flex-1 py-3.5 rounded-xl border border-white/[0.08] text-white font-bold hover:bg-white/[0.03] transition-all text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold hover:from-blue-500 hover:to-indigo-500 transition-all shadow-lg shadow-blue-600/20 text-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Channel Modal */}
      {isCreateChannelModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsCreateChannelModalOpen(false)} />
          <div className="relative w-full max-w-md bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl shadow-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
                <Hash className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">New Channel</h2>
                <p className="text-slate-500 text-sm">Create a workspace-wide chat room.</p>
              </div>
            </div>

            <form onSubmit={handleCreateChannel} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Channel Name</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
                    <Hash className="w-4 h-4" />
                  </div>
                  <input
                    required
                    type="text"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    placeholder="e.g. general-chat"
                    className="w-full bg-white/[0.03] border border-white/[0.08] focus:border-blue-500/40 rounded-xl pl-11 pr-5 py-3.5 text-white placeholder:text-slate-600 transition-all outline-none focus:ring-4 focus:ring-blue-500/5"
                  />
                </div>
                <p className="text-[10px] text-slate-600 px-1">Names must be lowercase and use hyphens for spaces.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateChannelModalOpen(false)}
                  className="flex-1 py-3.5 rounded-xl border border-white/[0.08] text-white font-bold hover:bg-white/[0.03] transition-all text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingChannel}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold hover:from-indigo-500 hover:to-blue-500 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 text-sm"
                >
                  {isCreatingChannel ? 'Creating...' : 'Create Channel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {isVideoModalOpen && activeVideo && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-10">
          <div className="relative w-full max-w-5xl aspect-video bg-black rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/10">
            <div className="absolute top-6 right-6 z-50 flex gap-2">
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-xl transition-all"
              >
                ✕
              </button>
            </div>

            <div className="absolute inset-0 flex items-center justify-center">
              {/* Simulated Player / Placeholder for demo */}
              <video
                controls
                autoPlay
                className="w-full h-full object-contain"
                src="https://www.w3schools.com/html/mov_bbb.mp4"
              />
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black to-transparent pointer-events-none">
              <h3 className="text-xl font-bold text-white mb-1">{activeVideo.meeting_title || 'Meeting Recording'}</h3>
              <p className="text-sm text-slate-400">Recorded on {new Date(activeVideo.created_at).toLocaleDateString()} • {formatDuration(activeVideo.duration_seconds)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
