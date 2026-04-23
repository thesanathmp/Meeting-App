'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Users,
  Building2,
  LayoutDashboard,
  ShieldCheck,
  Activity,
  Settings,
  PlusCircle,
  Search,
  Bell,
  Edit2,
  Trash2,
  Globe,
  CreditCard,
  Hash
} from 'lucide-react';
import { toast } from 'sonner';

export default function SuperAdminDashboard() {
  const { user, isAuthenticated, logout, token } = useAuthStore();
  const router = useRouter();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ company_name: '', domain_name: '', admin_name: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [planFormData, setPlanFormData] = useState({
    name: '',
    display_name: '',
    max_participants: 10,
    session_time_limit_mins: 60,
    recording_enabled: false,
    screen_share_enabled: true,
    grace_period_secs: 300,
  });
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [planMessage, setPlanMessage] = useState('');
  const [tenants, setTenants] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [isTenantsLoading, setIsTenantsLoading] = useState(false);
  const [isEditTenantModalOpen, setIsEditTenantModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<any>(null);
  const [isUpdatingTenant, setIsUpdatingTenant] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'tenants' | 'users' | 'logs' | 'rules'>('overview');

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated && (!isAuthenticated || user?.role !== 'superadmin')) {
      router.push('/superadmin/login');
    }
  }, [isAuthenticated, user, router, isHydrated]);

  const handleRegisterTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register-tenant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        setMessage('✅ Tenant created successfully!');
        setFormData({ company_name: '', domain_name: '', admin_name: '', password: '' });
        setTimeout(() => setIsModalOpen(false), 2000);
      } else {
        setMessage(`❌ ${data.message}`);
      }
    } catch (err) {
      setMessage('❌ Failed to connect to server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPlanLoading(true);
    setPlanMessage('');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: planFormData.name,
          display_name: planFormData.display_name,
          max_participants: planFormData.max_participants,
          session_time_limit_mins: planFormData.session_time_limit_mins,
          recording_enabled: planFormData.recording_enabled,
          screen_share_enabled: planFormData.screen_share_enabled,
          grace_period_secs: planFormData.grace_period_secs
        }),
      });

      const data = await response.json();
      if (data.success) {
        setPlanMessage('✅ Plan created successfully!');
        setPlanFormData({ name: '', display_name: '', max_participants: 10, session_time_limit_mins: 60, recording_enabled: false, screen_share_enabled: true, grace_period_secs: 300 });
        setTimeout(() => setIsPlanModalOpen(false), 2000);
      } else {
        setPlanMessage(`❌ ${data.message || 'Failed to create plan'}`);
      }
    } catch (err) {
      setPlanMessage('❌ Failed to connect to server.');
    } finally {
      setIsPlanLoading(false);
    }
  };

  const fetchTenants = async () => {
    setIsTenantsLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setTenants(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch tenants:', err);
    } finally {
      setIsTenantsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'tenants' && token) {
      fetchTenants();
      fetchPlans();
    }
  }, [activeTab, token]);

  const fetchPlans = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`);
      const data = await response.json();
      if (data.success) {
        setPlans(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch plans:', err);
    }
  };

  const handleDeleteTenant = async (id: number) => {
    if (!confirm('Are you sure you want to permanently delete this organization? All data will be lost.')) return;
    
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Tenant removed successfully');
        fetchTenants();
      } else {
        toast.error(data.message || 'Failed to delete tenant');
      }
    } catch (err) {
      toast.error('Connection error');
    }
  };

  const handleUpdateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;

    setIsUpdatingTenant(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/${editingTenant.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          name: editingTenant.name,
          region: editingTenant.region,
          plan_id: editingTenant.plan_id
        })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Organization updated');
        setIsEditTenantModalOpen(false);
        fetchTenants();
      } else {
        toast.error(data.message || 'Update failed');
      }
    } catch (err) {
      toast.error('Connection error');
    } finally {
      setIsUpdatingTenant(false);
    }
  };

  if (!isHydrated || !isAuthenticated || user?.role !== 'superadmin') return null;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="flex h-screen bg-[#050505] text-slate-300 relative">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-white/[0.02] backdrop-blur-3xl flex flex-col z-10 shadow-[4px_0_24px_rgba(0,0,0,0.2)]">
        <div className="p-6 border-b border-white/5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">MeetingApp</span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <NavItem 
            icon={<LayoutDashboard className="w-4 h-4" />} 
            label="Global Overview" 
            active={activeTab === 'overview'} 
            onClick={() => setActiveTab('overview')}
          />
          <NavItem 
            icon={<Building2 className="w-4 h-4" />} 
            label="Manage Tenants" 
            active={activeTab === 'tenants'} 
            onClick={() => setActiveTab('tenants')}
          />
          <NavItem 
            icon={<Users className="w-4 h-4" />} 
            label="Active Users" 
            active={activeTab === 'users'} 
            onClick={() => setActiveTab('users')}
          />
          <NavItem 
            icon={<Activity className="w-4 h-4" />} 
            label="Real-time Logs" 
            active={activeTab === 'logs'} 
            onClick={() => setActiveTab('logs')}
          />
          <NavItem 
            icon={<Settings className="w-4 h-4" />} 
            label="Platform Rules" 
            active={activeTab === 'rules'} 
            onClick={() => setActiveTab('rules')}
          />
        </nav>

        <div className="p-4 border-t border-white/5">
          <button
            onClick={() => {
              logout();
              router.push('/superadmin/login');
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-white/5 flex items-center justify-end px-8 bg-[#050505]/50 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-500 hover:text-white transition-colors relative">
              <Bell className="w-5 h-5" />
              <div className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
            </button>
            <div className="h-8 w-[1px] bg-white/5 mx-2" />
            <div className="flex items-center gap-3">
              <div className="text-left">
                <p className="text-xs font-bold text-white leading-tight">{user.name}</p>
                <p className="text-[9px] text-indigo-400 font-mono tracking-widest uppercase">Platform ID: #0001</p>
              </div>
              <div className="w-8 h-8 flex items-center justify-center font-bold text-xs rounded-full bg-slate-800 border border-white/10 text-white">
                {user.name.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {activeTab === 'overview' ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-white tracking-tight">{getGreeting()}, {user.name}</h1>
                  <p className="text-slate-500 text-sm mt-1">Ready to manage the platform today? Here is your system snapshot.</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsPlanModalOpen(true)}
                    className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-all active:scale-95"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Create Plan Tier
                  </button>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Register New Tenant
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total Organizations" value="482" change="+12" />
                <StatCard label="Total Active Meetings" value="1,940" change="High Traffic" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-2xl p-6 h-80 flex flex-col shadow-[0_4px_40px_-10px_rgba(0,0,0,0.3)]">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-white text-sm">Organizational Growth</h3>
                  </div>
                  <div className="flex-1 flex items-center justify-center border-t border-dashed border-white/5">
                    <div className="text-center space-y-2">
                      <p className="text-slate-600 font-mono text-xs">Waiting for data stream from backend...</p>
                      <p className="text-[10px] text-slate-700">Service: TenantMetricsService.v1</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-2xl p-6 h-80 flex flex-col shadow-[0_4px_40px_-10px_rgba(0,0,0,0.3)]">
                  <h3 className="font-bold text-white text-sm mb-6">Superadmin Audit Log</h3>
                  <div className="space-y-4">
                    <ActivityItem label="New Workspace: Google Cloud" time="Just now" color="text-indigo-400" />
                    <ActivityItem label="Plan Set: Enterprise-Tier (#4)" time="12m ago" />
                    <ActivityItem label="Auth: Login Detected (ID: #0001)" time="24m ago" />
                    <ActivityItem label="Platform: Certificate Renewed" time="1h ago" />
                  </div>
                </div>
              </div>
            </>
          ) : activeTab === 'tenants' ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-white tracking-tight">Organization Management</h1>
                  <p className="text-slate-500 text-sm mt-1">Review and manage all onboarded tenants.</p>
                </div>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
                >
                  <PlusCircle className="w-4 h-4" />
                  Register New Tenant
                </button>
              </div>

              <div className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Organization</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Slug</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Region</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Plan</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {tenants.map((t) => (
                      <tr key={t.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-white font-bold text-xs">
                              {t.name.charAt(0)}
                            </div>
                            <span className="text-sm font-medium text-white">{t.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-indigo-400">/{t.slug}</td>
                        <td className="px-6 py-4">
                          <span className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-400 font-bold uppercase">{t.region || 'global'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-slate-400 font-medium">
                            {plans.find(p => p.id === t.plan_id)?.display_name || 'Standard'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                             <button 
                               onClick={() => { setEditingTenant(t); setIsEditTenantModalOpen(true); }}
                               className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
                             >
                               <Edit2 className="w-3.5 h-3.5" />
                             </button>
                             <button 
                               onClick={() => handleDeleteTenant(t.id)}
                               className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all"
                             >
                               <Trash2 className="w-3.5 h-3.5" />
                             </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {isTenantsLoading && <div className="p-20 text-center text-slate-600 animate-pulse">Synchronizing organizational data...</div>}
                {!isTenantsLoading && tenants.length === 0 && (
                  <div className="p-20 text-center text-slate-600">No organizations found.</div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-20">
              <div className="w-20 h-20 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center">
                <Activity className="w-8 h-8 text-slate-700" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Tab under development</h3>
                <p className="text-slate-500 max-w-xs mx-auto">This administrative module is currently being configured.</p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Manual Tenant Registration Modal */}
      {isModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white/[0.06] backdrop-blur-3xl border border-white/20 rounded-[2rem] p-8 sm:p-10 w-full max-w-md shadow-[0_0_80px_-15px_rgba(79,70,229,0.15)] relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-white mb-2">Onboard New Tenant</h2>
            <p className="text-sm text-slate-500 mb-6">Create a new organization workspace and assign the primary administrator manually.</p>

            <form onSubmit={handleRegisterTenant} className="space-y-4">
              <input type="text" placeholder="Company Name (e.g. Acme Corp)" required value={formData.company_name} onChange={e => setFormData({ ...formData, company_name: e.target.value })} className="w-full bg-[#050505] border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              <input type="text" placeholder="Workspace Slug (e.g. acme)" required value={formData.domain_name} onChange={e => setFormData({ ...formData, domain_name: e.target.value })} className="w-full bg-[#050505] border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              <input type="text" placeholder="Admin Full Name" required value={formData.admin_name} onChange={e => setFormData({ ...formData, admin_name: e.target.value })} className="w-full bg-[#050505] border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              <input type="password" placeholder="Temporary Admin Password" required value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} className="w-full bg-[#050505] border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />

              {message && <p className="text-xs font-mono text-indigo-400 mt-2">{message}</p>}

              <button type="submit" disabled={isLoading} className="w-full py-3 mt-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-sm transition-all disabled:opacity-50">
                {isLoading ? 'Provisioning...' : 'Quick Provision Workspace'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Plan Modal */}
      {isPlanModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white/[0.06] backdrop-blur-3xl border border-white/20 rounded-[2rem] p-8 w-full max-w-md shadow-[0_0_80px_-15px_rgba(79,70,229,0.15)] relative">
            <button
              onClick={() => setIsPlanModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-white mb-2">Create Subscription Tier</h2>
            <p className="text-sm text-slate-500 mb-6">Define limits and feature flags for a new pricing plan.</p>

            <form onSubmit={handleCreatePlan} className="space-y-4">
              <input type="text" placeholder="Internal Slug (e.g. enterprise)" required value={planFormData.name} onChange={e => setPlanFormData({ ...planFormData, name: e.target.value })} className="w-full bg-[#050505]/50 border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              <input type="text" placeholder="Display Name (e.g. Enterprise Tier)" required value={planFormData.display_name} onChange={e => setPlanFormData({ ...planFormData, display_name: e.target.value })} className="w-full bg-[#050505]/50 border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              
              <div className="flex gap-4">
                <div className="w-1/2 space-y-1">
                  <label className="text-[10px] text-slate-500 font-bold ml-1">MAX PARTICIPANTS</label>
                  <input type="number" required value={planFormData.max_participants || ''} onChange={e => setPlanFormData({ ...planFormData, max_participants: parseInt(e.target.value) || 0 })} className="w-full bg-[#050505]/50 border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
                </div>
                <div className="w-1/2 space-y-1">
                  <label className="text-[10px] text-slate-500 font-bold ml-1">SESSION LIMIT (MINS)</label>
                  <input type="number" required value={planFormData.session_time_limit_mins || ''} onChange={e => setPlanFormData({ ...planFormData, session_time_limit_mins: parseInt(e.target.value) || 0 })} className="w-full bg-[#050505]/50 border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#050505]/50 border border-white/5 rounded-lg p-3">
                <span className="text-sm text-slate-300">Allow Screen Sharing</span>
                <input type="checkbox" checked={planFormData.screen_share_enabled} onChange={e => setPlanFormData({ ...planFormData, screen_share_enabled: e.target.checked })} className="accent-indigo-500 w-4 h-4" />
              </div>
              <div className="flex items-center justify-between bg-[#050505]/50 border border-white/5 rounded-lg p-3">
                <span className="text-sm text-slate-300">Allow Cloud Recording</span>
                <input type="checkbox" checked={planFormData.recording_enabled} onChange={e => setPlanFormData({ ...planFormData, recording_enabled: e.target.checked })} className="accent-indigo-500 w-4 h-4" />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold ml-1 uppercase tracking-widest">Host Grace Period (Seconds)</label>
                <input type="number" min="0" required value={planFormData.grace_period_secs} onChange={e => setPlanFormData({ ...planFormData, grace_period_secs: parseInt(e.target.value) || 0 })} className="w-full bg-[#050505]/50 border border-white/5 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              </div>

              {planMessage && <p className="text-xs font-mono text-indigo-400 mt-2">{planMessage}</p>}

              <button type="submit" disabled={isPlanLoading} className="w-full py-3 mt-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-sm transition-all disabled:opacity-50 flex justify-center">
                {isPlanLoading ? 'Broadcasting Plan...' : 'Create Plan Tier'}
              </button>
            </form>
          </div>
        </div>
      )}

       {/* Edit Tenant Modal */}
       {isEditTenantModalOpen && editingTenant && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white/[0.06] backdrop-blur-3xl border border-white/20 rounded-[2rem] p-8 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setIsEditTenantModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white"
            >
              ✕
            </button>
            <div className="flex items-center gap-3 mb-6">
               <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center">
                 <Building2 className="w-6 h-6 text-white" />
               </div>
               <div>
                 <h2 className="text-xl font-bold text-white tracking-tight">Configure Organization</h2>
                 <p className="text-sm text-slate-500">Adjust settings for {editingTenant.name}</p>
               </div>
             </div>

            <form onSubmit={handleUpdateTenant} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold ml-1 uppercase tracking-widest">Company Name</label>
                <input type="text" required value={editingTenant.name} onChange={e => setEditingTenant({ ...editingTenant, name: e.target.value })} className="w-full bg-[#050505] border border-white/10 rounded-xl p-3 text-sm text-white focus:border-indigo-500 outline-none" />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold ml-1 uppercase tracking-widest">Global Region</label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <select 
                    value={editingTenant.region || 'global'} 
                    onChange={e => setEditingTenant({ ...editingTenant, region: e.target.value })} 
                    className="w-full bg-[#050505] border border-white/10 rounded-xl p-3 pl-10 text-sm text-white focus:border-indigo-500 outline-none appearance-none"
                  >
                    <option value="global">Global (Default)</option>
                    <option value="us-east">US East (N. Virginia)</option>
                    <option value="us-west">US West (Oregon)</option>
                    <option value="eu-central">EU Central (Frankfurt)</option>
                    <option value="ap-south">AP South (Mumbai)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold ml-1 uppercase tracking-widest">Subscription Tier</label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <select 
                    value={editingTenant.plan_id || ''} 
                    onChange={e => setEditingTenant({ ...editingTenant, plan_id: parseInt(e.target.value) })} 
                    className="w-full bg-[#050505] border border-white/10 rounded-xl p-3 pl-10 text-sm text-white focus:border-indigo-500 outline-none appearance-none"
                  >
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>{p.display_name} ({p.name})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button" 
                  onClick={() => setIsEditTenantModalOpen(false)} 
                  className="flex-1 py-3 border border-white/10 rounded-xl text-white font-bold hover:bg-white/5 transition-all text-sm"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isUpdatingTenant}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-600/20"
                >
                  {isUpdatingTenant ? 'Saving...' : 'Update Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
       )}
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all font-medium text-sm group ${active ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'
      }`}>
      <span className={`${active ? 'text-white' : 'text-slate-600 group-hover:text-indigo-400'} transition-colors`}>
        {icon}
      </span>
      {label}
    </button>
  );
}

function StatCard({ label, value, change }: { label: string, value: string, change: string }) {
  return (
    <div className="bg-white/[0.04] backdrop-blur-2xl border border-white/10 p-6 rounded-2xl space-y-2 shadow-[0_4px_40px_-10px_rgba(0,0,0,0.3)] transition-all hover:bg-white/[0.06]">
      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</p>
      <div className="flex items-end justify-between">
        <h3 className="text-2xl font-bold text-white tracking-tighter">{value}</h3>
        <span className="text-[10px] font-mono text-indigo-500">{change}</span>
      </div>
    </div>
  );
}

function ActivityItem({ label, time, color = 'text-slate-300' }: { label: string, time: string, color?: string }) {
  return (
    <div className="flex items-center justify-between text-xs py-1">
      <span className={`${color} font-medium`}>{label}</span>
      <span className="text-slate-600 font-mono text-[10px]">{time}</span>
    </div>
  );
}
