import { Activity, CreditCard, PlusCircle, Loader2, Building2, Globe, TrendingUp } from 'lucide-react';
import { StatCard } from './Common';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface OverviewTabProps {
  user: any;
  setIsPlanSidebarOpen: (open: boolean) => void;
  setIsModalOpen: (open: boolean) => void;
  stats: {
    total_tenants: number;
    active_meetings: number;
    total_users: number;
    total_meetings: number;
    growth: { month: string; count: number }[];
  } | null;
  tenants: any[];
}

export function OverviewTab({ user, setIsPlanSidebarOpen, setIsModalOpen, stats, tenants }: OverviewTabProps) {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  if (!stats && tenants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
        <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest animate-pulse">Synchronizing platform analytics...</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight leading-tight">
            {getGreeting()}, <span className="text-indigo-600">{user?.name}</span>
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium max-w-2xl">
            Platform oversight dashboard. Reviewing real-time system health and tenant activity.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Organizations" value={stats?.total_tenants?.toString() || '0'} />
        <StatCard label="Total Active Meetings" value={stats?.active_meetings?.toString() || '0'} />
        <StatCard label="Total Registered Users" value={stats?.total_users?.toLocaleString() || '0'} />
        <StatCard label="Total Sessions Hosted" value={stats?.total_meetings?.toLocaleString() || '0'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Growth Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 h-[350px] sm:h-[450px] flex flex-col shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div className="flex flex-col">
              <h3 className="font-black text-slate-800 text-[11px] sm:text-sm tracking-tight uppercase tracking-widest">Organizational Growth</h3>
              <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold mt-1 uppercase">Monthly New Registrations</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-100 rounded-full">
              <TrendingUp className="w-3 h-3 text-emerald-600" />
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Live Feed</span>
            </div>
          </div>
          
          <div className="flex-1 w-full -ml-4">
            {stats?.growth && stats.growth.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.growth} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      borderRadius: '16px', 
                      border: '1px solid #f1f5f9',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      padding: '12px'
                    }}
                    labelStyle={{ fontWeight: 900, fontSize: '10px', color: '#1e293b', marginBottom: '4px', textTransform: 'uppercase' }}
                    itemStyle={{ fontWeight: 700, fontSize: '12px', color: '#4f46e5' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#4f46e5" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#growthGradient)" 
                    animationDuration={2000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto">
                    <Activity className="w-6 h-6 text-slate-300" />
                  </div>
                  <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">No historical data available yet</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Tenant List */}
        <div className="bg-white border border-slate-200 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 h-[400px] sm:h-[450px] flex flex-col shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <h3 className="font-black text-slate-800 text-[11px] sm:text-sm uppercase tracking-widest">Registered Organizations</h3>
            <span className="text-[9px] sm:text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100 uppercase tracking-widest">{tenants.length} TOTAL</span>
          </div>

          <div className="space-y-3 sm:space-y-4 overflow-y-auto pr-2 custom-scrollbar">
            {tenants.length > 0 ? tenants.map((tenant, i) => (
              <div key={tenant.id} className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border border-slate-50 hover:border-indigo-100 hover:bg-indigo-50/30 transition-all duration-300 gap-4">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 font-black text-xs shadow-sm group-hover:text-indigo-600 group-hover:border-indigo-100 transition-colors flex-shrink-0">
                    {tenant.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-black text-slate-800 tracking-tight truncate">{tenant.name}</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Globe className="w-3 h-3 text-slate-300" />
                      <span className="text-[10px] text-slate-400 font-bold tracking-tight">/{tenant.slug}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 border-t sm:border-0 pt-3 sm:pt-0 mt-1 sm:mt-0">
                  <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest bg-white px-2 py-1 rounded-lg border border-slate-100 shadow-sm group-hover:border-indigo-100">
                    {tenant.region || 'GLOBAL'}
                  </span>
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-[0.1em]">Tier #{tenant.plan_id || '0'}</span>
                </div>
              </div>
            )) : (
              <div className="text-center py-20">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                  <Building2 className="w-6 h-6 text-slate-200" />
                </div>
                <p className="text-xs text-slate-400 uppercase font-black tracking-widest">No organizations found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
