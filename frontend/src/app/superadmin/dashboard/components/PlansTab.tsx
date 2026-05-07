import { Hash, Activity, Star, Shield, Zap, Gem, Crown, Rocket } from 'lucide-react';

interface PlansTabProps {
  plans: any[];
  planFormData: any;
  setPlanFormData: (data: any) => void;
  handleCreatePlan: (e: React.FormEvent) => void;
  isPlanLoading: boolean;
  setEditingPlan: (plan: any) => void;
  setIsEditPlanModalOpen: (val: boolean) => void;
  handleDeletePlan: (id: number) => void;
  isDeletingPlan: number | null;
}

const AVAILABLE_ICONS = [
  { key: 'Hash', icon: Hash },
  { key: 'Star', icon: Star },
  { key: 'Shield', icon: Shield },
  { key: 'Zap', icon: Zap },
  { key: 'Gem', icon: Gem },
  { key: 'Crown', icon: Crown },
  { key: 'Rocket', icon: Rocket }
];

export function PlansTab({
  plans,
  planFormData,
  setPlanFormData,
  handleCreatePlan,
  isPlanLoading,
  setEditingPlan,
  setIsEditPlanModalOpen,
  handleDeletePlan,
  isDeletingPlan
}: PlansTabProps) {
  const getIcon = (key: string) => {
    const found = AVAILABLE_ICONS.find(i => i.key === key);
    return found ? found.icon : Hash;
  };

  return (
    <div className="space-y-10 max-w-6xl animate-in fade-in duration-700">
      <div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-800 tracking-tight">Subscription Tiers</h1>
        <p className="text-slate-500 text-sm mt-2 font-medium">Configure platform pricing structures, user capacities, and feature entitlements.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Create New Tier */}
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 sm:p-10 space-y-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
          <h3 className="text-[11px] font-black text-indigo-600 uppercase tracking-[0.2em]">Configure New Tier</h3>
          <form onSubmit={handleCreatePlan} className="space-y-6">
            <div className="space-y-4">
              <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Select Visual Icon</label>
              <div className="flex flex-wrap gap-3">
                {AVAILABLE_ICONS.map(({ key, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPlanFormData({ ...planFormData, icon_key: key })}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-all ${
                      planFormData.icon_key === key 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200' 
                        : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-indigo-200 hover:text-indigo-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Internal Slug</label>
                <input type="text" placeholder="e.g. enterprise" required value={planFormData.name} onChange={e => setPlanFormData({ ...planFormData, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all placeholder:text-slate-300 font-bold" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Display Name</label>
                <input type="text" placeholder="e.g. Enterprise Tier" required value={planFormData.display_name} onChange={e => setPlanFormData({ ...planFormData, display_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all placeholder:text-slate-300 font-bold" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Max Participants</label>
                <input type="number" required value={planFormData.max_participants || ''} onChange={e => setPlanFormData({ ...planFormData, max_participants: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-bold" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Limit (Mins)</label>
                <input type="number" required value={planFormData.session_time_limit_mins || ''} onChange={e => setPlanFormData({ ...planFormData, session_time_limit_mins: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-bold" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Max Concurrent Meetings</label>
                <input type="number" required value={planFormData.max_concurrent_meetings || ''} onChange={e => setPlanFormData({ ...planFormData, max_concurrent_meetings: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-bold" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Max Breakout Rooms</label>
                <input type="number" required value={planFormData.max_breakout_rooms || ''} onChange={e => setPlanFormData({ ...planFormData, max_breakout_rooms: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-bold" />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Feature Entitlements</label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Monthly Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={planFormData.monthly_price || ''}
                    onChange={e => setPlanFormData({ ...planFormData, monthly_price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500"
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Currency</label>
                  <select
                    value={planFormData.currency || 'USD'}
                    onChange={e => setPlanFormData({ ...planFormData, currency: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-indigo-500 appearance-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl p-4 px-5">
                  <span className="text-sm text-slate-600 font-bold">Screen Sharing</span>
                  <input type="checkbox" checked={planFormData.screen_share_enabled} onChange={e => setPlanFormData({ ...planFormData, screen_share_enabled: e.target.checked })} className="accent-indigo-600 w-5 h-5 rounded-lg" />
                </div>
                <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl p-4 px-5">
                  <span className="text-sm text-slate-600 font-bold">Cloud Recording</span>
                  <input type="checkbox" checked={planFormData.recording_enabled} onChange={e => setPlanFormData({ ...planFormData, recording_enabled: e.target.checked })} className="accent-indigo-600 w-5 h-5 rounded-lg" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase font-black text-slate-400 ml-1 tracking-widest">Host Grace Period (Seconds)</label>
              <input type="number" min="0" required value={planFormData.grace_period_secs} onChange={e => setPlanFormData({ ...planFormData, grace_period_secs: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-bold" />
            </div>

            <button type="submit" disabled={isPlanLoading} className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm transition-all disabled:opacity-50 flex justify-center shadow-xl shadow-slate-900/10 active:scale-[0.98] uppercase tracking-widest">
              {isPlanLoading ? 'Deploying Plan...' : 'Publish Tier'}
            </button>
          </form>
        </div>

        {/* Existing Tiers */}
        <div className="space-y-8">
          <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Active Subscription Ecosystem</h3>
          <div className="grid gap-4">
            {plans.map(p => {
              const Icon = getIcon(p.icon_key);
              return (
                <div key={p.id} className="bg-white border border-slate-200 rounded-[2.5rem] p-6 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/5 transition-all group relative overflow-hidden">
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-black text-slate-800 tracking-tight text-lg">{p.display_name}</h4>
                        <p className="text-[10px] text-slate-400 font-black tracking-widest uppercase mt-1">{p.name} tier</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-indigo-600 tracking-tight">{p.max_participants} Seats</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest">{p.session_time_limit_mins}m session</p>
                      <div className="flex flex-col items-end mt-1">
                        <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest">{p.max_concurrent_meetings} Concurrent</p>
                        <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest">{p.max_breakout_rooms || 0} Breakouts</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 pt-6 border-t border-slate-50 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 font-black uppercase tracking-widest">
                        <div className={`w-2 h-2 rounded-full ${p.screen_share_enabled ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-slate-200'}`} />
                        Screen Share
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 font-black uppercase tracking-widest">
                        <div className={`w-2 h-2 rounded-full ${p.recording_enabled ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-slate-200'}`} />
                        Recording
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-indigo-600 font-black bg-indigo-50 px-3 py-1 rounded-xl border border-indigo-100 uppercase tracking-widest">
                        <Activity className="w-3 h-3" />
                        {p.grace_period_secs}s grace
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                      <button 
                        onClick={() => { setEditingPlan({...p}); setIsEditPlanModalOpen(true); }}
                        className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition-all"
                        title="Edit Tier"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      </button>
                      <button 
                        onClick={() => handleDeletePlan(p.id)}
                        disabled={isDeletingPlan === p.id}
                        className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all disabled:opacity-50"
                        title="Delete Tier"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {plans.length === 0 && (
              <div className="p-12 text-center border-2 border-dashed border-white/5 rounded-3xl">
                <p className="text-slate-600 text-sm">No custom tiers defined.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
