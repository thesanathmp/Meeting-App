'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Building2,
  LayoutDashboard,
  ShieldCheck,
  Activity,
  Settings,
  PlusCircle,
  Globe,
  CreditCard,
  LogOut,
  CheckCircle2,
  Hash,
  Star,
  Zap,
  Gem,
  Crown,
  Rocket,
  Shield,
  Menu
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';

// Modular Components
import { NavItem } from './components/Common';
import { OverviewTab } from './components/OverviewTab';
import { TenantsTab } from './components/TenantsTab';
import { PlansTab } from './components/PlansTab';
import { RulesTab } from './components/RulesTab';

export default function SuperAdminDashboard() {
  const { user, isAuthenticated, logout, token } = useAuthStore();
  const router = useRouter();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ company_name: '', domain_name: '', admin_name: '', password: '', plan_name: '' });
  const [isLoading, setIsLoading] = useState(false);

  const [isPlanSidebarOpen, setIsPlanSidebarOpen] = useState(false);
  const [planFormData, setPlanFormData] = useState({
    name: '',
    display_name: '',
    max_participants: 10,
    session_time_limit_mins: 60,
    max_concurrent_meetings: 1,
    max_breakout_rooms: 0,
    recording_enabled: false,
    screen_share_enabled: true,
    grace_period_secs: 300,
    icon_key: 'Hash',
    monthly_price: 0,
    currency: 'USD'
  });
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [tenants, setTenants] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [isTenantsLoading, setIsTenantsLoading] = useState(false);
  const [isEditTenantModalOpen, setIsEditTenantModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<any>(null);
  const [isUpdatingTenant, setIsUpdatingTenant] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'tenants' | 'plans' | 'users' | 'logs' | 'rules'>('overview');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [retentionPolicies, setRetentionPolicies] = useState<any[]>([]);
  const [isRetentionLoading, setIsRetentionLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [isEditPlanModalOpen, setIsEditPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
  const [isDeletingPlan, setIsDeletingPlan] = useState<number | null>(null);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Initialize real-time notification socket
  useNotificationSocket();

  useEffect(() => {
    if (isHydrated && (!isAuthenticated || user?.role !== 'superadmin')) {
      router.push('/superadmin/login');
    }
  }, [isAuthenticated, user, router, isHydrated]);

  const handleRegisterTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register-tenant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Tenant created successfully!');
        setFormData({ company_name: '', domain_name: '', admin_name: '', password: '', plan_name: '' });
        setTimeout(() => setIsModalOpen(false), 2000);
        if (activeTab === 'tenants') fetchTenants();
      } else {
        toast.error(data.message || 'Failed to create tenant');
      }
    } catch (err) {
      toast.error('Failed to connect to server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPlanLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(planFormData),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Plan created successfully!');
        setPlanFormData({ name: '', display_name: '', max_participants: 10, session_time_limit_mins: 60, max_concurrent_meetings: 1, max_breakout_rooms: 0, recording_enabled: false, screen_share_enabled: true, grace_period_secs: 300, icon_key: 'Hash', monthly_price: 0, currency: 'USD' });
        setTimeout(() => setIsPlanSidebarOpen(false), 2000);
        fetchPlans();
      } else {
        toast.error(data.message || 'Failed to create plan');
      }
    } catch (err) {
      toast.error('Failed to connect to server.');
    } finally {
      setIsPlanLoading(false);
    }
  };

  const handleUpdatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setIsUpdatingPlan(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans/${editingPlan.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editingPlan),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Plan updated successfully!');
        setIsEditPlanModalOpen(false);
        fetchPlans();
      } else {
        toast.error(data.message || 'Failed to update plan');
      }
    } catch (err) {
      toast.error('Connection error.');
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const handleDeletePlan = async (id: number) => {
    if (!confirm('Are you sure? This will affect all tenants on this plan.')) return;
    setIsDeletingPlan(id);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Plan deleted');
        fetchPlans();
      } else {
        toast.error(data.message || 'Deletion failed');
      }
    } catch (err) {
      toast.error('Connection error');
    } finally {
      setIsDeletingPlan(null);
    }
  };

  const fetchTenants = async () => {
    setIsTenantsLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) setTenants(data.data);
    } catch (err) {
      console.error('Failed to fetch tenants:', err);
    } finally {
      setIsTenantsLoading(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`);
      const data = await response.json();
      if (data.success) setPlans(data.data);
    } catch (err) {
      console.error('Failed to fetch plans:', err);
    }
  };

  const fetchRetentionPolicies = async () => {
    setIsRetentionLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/retention`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) setRetentionPolicies(data.data);
    } catch (err) {
      console.error('Failed to fetch retention policies:', err);
    } finally {
      setIsRetentionLoading(false);
    }
  };

  const fetchDashboardStats = async () => {
    setIsStatsLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/analytics/dashboard-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.data.stats);
        setActivities(data.data.activities);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    } finally {
      setIsStatsLoading(false);
    }
  };

  const handleUpdateRetention = async (entity: string, days: number) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/retention`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ entity_type: entity, retention_days: days, is_active: true })
      });
      const data = await response.json();
      if (data.success) {
        toast.success(`Retention updated!`);
        fetchRetentionPolicies();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error('Network error');
    }
  };

  const handleDeleteTenant = async (id: number) => {
    if (!confirm('Are you sure you want to permanently delete this organization?')) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Tenant removed');
        fetchTenants();
      } else {
        toast.error(data.message || 'Failed to delete');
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

  useEffect(() => {
    if (token) {
      if (activeTab === 'overview') {
        fetchDashboardStats();
        fetchTenants();
      } else if (activeTab === 'tenants') {
        fetchTenants();
        fetchPlans();
      } else if (activeTab === 'plans') {
        fetchPlans();
      } else if (activeTab === 'rules') {
        fetchRetentionPolicies();
      }
    }
  }, [activeTab, token]);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (!isHydrated || !isAuthenticated || user?.role !== 'superadmin') return null;

  return (
    <div className="flex h-screen bg-slate-50 text-slate-600 relative font-medium overflow-hidden">
      {/* Sidebar - Desktop & Mobile */}
      <AnimatePresence>
        {(isSidebarOpen || (typeof window !== 'undefined' && window.innerWidth >= 1024)) && (
          <>
            {/* Mobile Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[40] lg:hidden"
            />
            
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed lg:static inset-y-0 left-0 w-72 border-r border-slate-200 bg-slate-50 flex flex-col z-[50] shadow-sm lg:shadow-none"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
                    <ShieldCheck className="w-6 h-6 text-white" />
                  </div>
                  <span className="font-black text-slate-800 tracking-tight text-xl">MeetingApp</span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-400">
                  <PlusCircle className="w-5 h-5 rotate-45" />
                </button>
              </div>

              <nav className="flex-1 p-4 space-y-1">
                <NavItem icon={<LayoutDashboard className="w-4 h-4" />} label="Global Overview" active={activeTab === 'overview'} onClick={() => { setActiveTab('overview'); setIsSidebarOpen(false); }} />
                <NavItem icon={<Building2 className="w-4 h-4" />} label="Manage Tenants" active={activeTab === 'tenants'} onClick={() => { setActiveTab('tenants'); setIsSidebarOpen(false); }} />
                <NavItem icon={<CreditCard className="w-4 h-4" />} label="Plan Tiers" active={activeTab === 'plans'} onClick={() => { setActiveTab('plans'); setIsSidebarOpen(false); }} />
                <NavItem icon={<Settings className="w-4 h-4" />} label="Platform Rules" active={activeTab === 'rules'} onClick={() => { setActiveTab('rules'); setIsSidebarOpen(false); }} />
              </nav>

              <div className="p-6 border-t border-slate-100">
                <button
                  onClick={() => {
                    setIsLoggingOut(true);
                    setTimeout(() => {
                      logout();
                      router.push('/superadmin/login');
                    }, 1500);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all text-sm font-black uppercase tracking-widest group"
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-50 group-hover:bg-red-100/50 transition-colors">
                    <LogOut className="w-4 h-4" />
                  </div>
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-20 border-b border-slate-200 flex items-center justify-between lg:justify-end px-6 sm:px-10 bg-white/80 backdrop-blur-xl z-[30] shadow-sm">
          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="lg:hidden p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-white transition-all shadow-sm"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4 sm:gap-6">
            <NotificationCenter />
            <div className="h-10 w-px bg-slate-200 mx-1 sm:mx-2" />
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="text-right hidden xs:block">
                <p className="text-sm font-black text-slate-800 leading-tight truncate max-w-[120px]">{user.name}</p>
                <p className="text-[10px] text-indigo-600 font-black tracking-widest uppercase mt-1">Platform Admin</p>
              </div>
              <div className="w-10 h-10 flex items-center justify-center font-black text-sm rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
                {user.name.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.25 }}
              className="space-y-6 sm:space-y-8"
            >
              {activeTab === 'overview' && <OverviewTab user={user} setIsPlanSidebarOpen={setIsPlanSidebarOpen} setIsModalOpen={setIsModalOpen} stats={stats} tenants={tenants} />}
              {activeTab === 'tenants' && <TenantsTab tenants={tenants} plans={plans} isTenantsLoading={isTenantsLoading} setIsModalOpen={setIsModalOpen} setEditingTenant={setEditingTenant} setIsEditTenantModalOpen={setIsEditTenantModalOpen} handleDeleteTenant={handleDeleteTenant} />}
              {activeTab === 'plans' && <PlansTab plans={plans} planFormData={planFormData} setPlanFormData={setPlanFormData} handleCreatePlan={handleCreatePlan} isPlanLoading={isPlanLoading} setEditingPlan={setEditingPlan} setIsEditPlanModalOpen={setIsEditPlanModalOpen} handleDeletePlan={handleDeletePlan} isDeletingPlan={isDeletingPlan} />}
              {activeTab === 'rules' && <RulesTab retentionPolicies={retentionPolicies} handleUpdateRetention={handleUpdateRetention} token={token} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* --- MODALS --- */}
      {/* Onboard Tenant Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600" />
            <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-50 text-slate-400">✕</button>
            <h2 className="text-2xl font-black text-slate-800 mb-2 tracking-tight">Onboard Tenant</h2>
            <p className="text-sm text-slate-500 mb-8 font-medium">Initialize a new organization workspace and administrator.</p>

            <form onSubmit={handleRegisterTenant} className="space-y-5">
              <input type="text" placeholder="Company Name" required value={formData.company_name} onChange={e => setFormData({ ...formData, company_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm font-bold outline-none focus:border-indigo-500" />
              <input type="text" placeholder="Workspace Slug" required value={formData.domain_name} onChange={e => setFormData({ ...formData, domain_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm font-bold outline-none focus:border-indigo-500" />
              <input type="text" placeholder="Admin Name" required value={formData.admin_name} onChange={e => setFormData({ ...formData, admin_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm font-bold outline-none focus:border-indigo-500" />
              <input type="password" placeholder="Password" required value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm font-bold outline-none focus:border-indigo-500" />
              <select required value={formData.plan_name} onChange={e => setFormData({ ...formData, plan_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm font-bold outline-none appearance-none">
                <option value="" disabled>Select a plan</option>
                {plans.map((p: any) => <option key={p.id} value={p.name}>{p.display_name}</option>)}
              </select>
              <button type="submit" disabled={isLoading} className="w-full py-4 mt-4 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest disabled:opacity-50">
                {isLoading ? 'Provisioning...' : 'Deploy Workspace'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Tenant Modal */}
      {isEditTenantModalOpen && editingTenant && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-600 to-blue-600" />
            <button onClick={() => setIsEditTenantModalOpen(false)} className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-50 text-slate-400">✕</button>
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shadow-sm">
                <Building2 className="w-7 h-7 text-indigo-600" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">Configure Org</h2>
            </div>
            <form onSubmit={handleUpdateTenant} className="space-y-6">
              <input type="text" value={editingTenant.name} onChange={e => setEditingTenant({ ...editingTenant, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none" />
              <select value={editingTenant.region || 'global'} onChange={e => setEditingTenant({ ...editingTenant, region: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none">
                <option value="global">Global (Default)</option>
                <option value="us-east">US East (N. Virginia)</option>
                <option value="eu-west">EU West (Dublin)</option>
              </select>
              <select value={editingTenant.plan_id || ''} onChange={e => setEditingTenant({ ...editingTenant, plan_id: parseInt(e.target.value) })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none">
                {plans.map(p => <option key={p.id} value={p.id}>{p.display_name}</option>)}
              </select>
              <div className="flex gap-4">
                <button type="button" onClick={() => setIsEditTenantModalOpen(false)} className="flex-1 py-4 bg-white border border-slate-200 rounded-2xl text-slate-500 font-black uppercase tracking-widest text-xs">Cancel</button>
                <button type="submit" disabled={isUpdatingTenant} className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Plan Tier Sidebar (Creation) */}
      <AnimatePresence>
        {isPlanSidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsPlanSidebarOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]" />
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25 }} className="fixed top-0 right-0 h-full w-full max-w-md bg-[#0a0a0a] border-l border-white/10 z-[101] flex flex-col p-8">
              <div className="flex justify-between items-center mb-10">
                <h2 className="text-xl font-bold text-white tracking-tight">New Subscription Tier</h2>
                <button onClick={() => setIsPlanSidebarOpen(false)} className="text-slate-500 hover:text-white">✕</button>
              </div>
              <form onSubmit={handleCreatePlan} className="space-y-6">
                <input type="text" placeholder="Internal Slug" required value={planFormData.name} onChange={e => setPlanFormData({ ...planFormData, name: e.target.value })} className="w-full bg-white/[0.03] border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none" />
                <input type="text" placeholder="Display Name" required value={planFormData.display_name} onChange={e => setPlanFormData({ ...planFormData, display_name: e.target.value })} className="w-full bg-white/[0.03] border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none" />
                <div className="grid grid-cols-2 gap-4">
                  <input type="number" placeholder="Max Seats" required value={planFormData.max_participants || ''} onChange={e => setPlanFormData({ ...planFormData, max_participants: parseInt(e.target.value) || 0 })} className="w-full bg-white/[0.03] border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none" />
                  <input type="number" placeholder="Mins Limit" required value={planFormData.session_time_limit_mins || ''} onChange={e => setPlanFormData({ ...planFormData, session_time_limit_mins: parseInt(e.target.value) || 0 })} className="w-full bg-white/[0.03] border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-500 ml-1 tracking-widest">Concurrent Meetings</label>
                  <input type="number" placeholder="Max Concurrent" required value={planFormData.max_concurrent_meetings || ''} onChange={e => setPlanFormData({ ...planFormData, max_concurrent_meetings: parseInt(e.target.value) || 0 })} className="w-full bg-white/[0.03] border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none" />
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Screen Sharing</span>
                    <input type="checkbox" checked={planFormData.screen_share_enabled} onChange={e => setPlanFormData({ ...planFormData, screen_share_enabled: e.target.checked })} />
                  </div>
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Recording</span>
                    <input type="checkbox" checked={planFormData.recording_enabled} onChange={e => setPlanFormData({ ...planFormData, recording_enabled: e.target.checked })} />
                  </div>
                </div>
                <button type="submit" disabled={isPlanLoading} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold text-sm">Create Tier</button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {isEditPlanModalOpen && editingPlan && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="bg-white border border-slate-200 rounded-[2.5rem] w-full max-w-2xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-600 to-blue-600" />
            <button onClick={() => setIsEditPlanModalOpen(false)} className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-50 text-slate-400 z-10">✕</button>
            
            <div className="p-8 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shadow-sm">
                  <CreditCard className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-800 tracking-tight">Edit Plan Tier</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Subscription Configuration</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpdatePlan} className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column: Core Info & Pricing */}
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Icon & Identity</label>
                    <div className="flex flex-wrap gap-2.5 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      {[
                        { key: 'Hash', icon: Hash },
                        { key: 'Star', icon: Star },
                        { key: 'Shield', icon: Shield },
                        { key: 'Zap', icon: Zap },
                        { key: 'Gem', icon: Gem },
                        { key: 'Crown', icon: Crown },
                        { key: 'Rocket', icon: Rocket }
                      ].map(({ key, icon: Icon }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setEditingPlan({ ...editingPlan, icon_key: key })}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
                            editingPlan.icon_key === key 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                              : 'bg-white border-slate-200 text-slate-400 hover:border-indigo-200'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Plan Name</label>
                    <input type="text" value={editingPlan.display_name} onChange={e => setEditingPlan({ ...editingPlan, display_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Monthly Price</label>
                      <input type="number" step="0.01" value={editingPlan.monthly_price} onChange={e => setEditingPlan({ ...editingPlan, monthly_price: parseFloat(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Currency</label>
                      <select value={editingPlan.currency} onChange={e => setEditingPlan({ ...editingPlan, currency: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors">
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="INR">INR (₹)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Right Column: Resource Limits */}
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Max Seats</label>
                      <input type="number" value={editingPlan.max_participants} onChange={e => setEditingPlan({ ...editingPlan, max_participants: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Minutes Limit</label>
                      <input type="number" value={editingPlan.session_time_limit_mins} onChange={e => setEditingPlan({ ...editingPlan, session_time_limit_mins: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Concurrent Rooms</label>
                      <input type="number" value={editingPlan.max_concurrent_meetings} onChange={e => setEditingPlan({ ...editingPlan, max_concurrent_meetings: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Breakout Rooms</label>
                      <input type="number" value={editingPlan.max_breakout_rooms} onChange={e => setEditingPlan({ ...editingPlan, max_breakout_rooms: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Grace Period (Seconds)</label>
                    <input type="number" value={editingPlan.grace_period_secs} onChange={e => setEditingPlan({ ...editingPlan, grace_period_secs: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 transition-colors" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl p-3.5 px-5">
                      <span className="text-xs text-slate-500 font-black uppercase tracking-widest">Screen</span>
                      <input type="checkbox" checked={editingPlan.screen_share_enabled} onChange={e => setEditingPlan({ ...editingPlan, screen_share_enabled: e.target.checked })} className="accent-indigo-600 w-5 h-5 cursor-pointer" />
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl p-3.5 px-5">
                      <span className="text-xs text-slate-500 font-black uppercase tracking-widest">Record</span>
                      <input type="checkbox" checked={editingPlan.recording_enabled} onChange={e => setEditingPlan({ ...editingPlan, recording_enabled: e.target.checked })} className="accent-indigo-600 w-5 h-5 cursor-pointer" />
                    </div>
                  </div>
                </div>
              </div>
            </form>

            <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex gap-4">
              <button type="button" onClick={() => setIsEditPlanModalOpen(false)} className="flex-1 py-4 bg-white border border-slate-200 rounded-2xl text-slate-500 font-black uppercase tracking-widest text-xs hover:bg-slate-50 transition-colors">Cancel</button>
              <button onClick={handleUpdatePlan} disabled={isUpdatingPlan} className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
                {isUpdatingPlan ? 'Saving Changes...' : 'Update Tier'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Overlay */}
      <AnimatePresence>
        {isLoggingOut && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[200] bg-slate-50 flex items-center justify-center">
            <div className="text-center">
              <CheckCircle2 className="w-12 h-12 text-indigo-600 mx-auto mb-4" />
              <h2 className="text-2xl font-black text-slate-800">Logging Out</h2>
              <p className="text-slate-500">Purging system credentials...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
