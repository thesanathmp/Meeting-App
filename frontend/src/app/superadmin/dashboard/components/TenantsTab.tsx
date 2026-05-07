import { Building2, Globe, CreditCard, Edit2, Trash2, PlusCircle } from 'lucide-react';

interface TenantsTabProps {
  tenants: any[];
  plans: any[];
  isTenantsLoading: boolean;
  setIsModalOpen: (open: boolean) => void;
  setEditingTenant: (tenant: any) => void;
  setIsEditTenantModalOpen: (open: boolean) => void;
  handleDeleteTenant: (id: number) => void;
}

export function TenantsTab({
  tenants,
  plans,
  isTenantsLoading,
  setIsModalOpen,
  setEditingTenant,
  setIsEditTenantModalOpen,
  handleDeleteTenant
}: TenantsTabProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-800 tracking-tight">Organization Control</h1>
          <p className="text-slate-500 text-sm mt-2 font-medium">Global oversight of all onboarded tenants and their performance metrics.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2.5 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3.5 rounded-2xl text-sm font-black shadow-xl shadow-indigo-600/20 transition-all active:scale-[0.98]"
        >
          <PlusCircle className="w-5 h-5" />
          Onboard Tenant
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Organization</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Entry Point</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Region</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Plan Tier</th>
              <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Settings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {tenants.map((t) => (
              <tr key={t.id} className="group hover:bg-slate-50 transition-all duration-300">
                <td className="px-8 py-5">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-black text-sm shadow-sm group-hover:bg-white transition-colors">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-black text-slate-800 tracking-tight">{t.name}</span>
                  </div>
                </td>
                <td className="px-8 py-5">
                  <div className="flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-slate-300" />
                    <span className="text-xs font-black text-indigo-600 tracking-tight">/{t.slug}</span>
                  </div>
                </td>
                <td className="px-8 py-5">
                  <span className="text-[10px] px-3 py-1.5 rounded-xl bg-slate-50 text-slate-500 font-black uppercase tracking-widest border border-slate-100">{t.region || 'global'}</span>
                </td>
                <td className="px-8 py-5">
                  <span className="inline-flex items-center gap-2 text-[10px] px-3 py-1.5 rounded-xl font-black uppercase tracking-widest border bg-indigo-50 text-indigo-600 border-indigo-100 shadow-sm shadow-indigo-600/5">
                    <CreditCard className="w-3 h-3" />
                    {plans.find(p => p.id === t.plan_id)?.display_name || 'Standard'}
                  </span>
                </td>
                <td className="px-8 py-5 text-right">
                  <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <button
                      onClick={() => { setEditingTenant(t); setIsEditTenantModalOpen(true); }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 shadow-sm transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTenant(t.id)}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-red-600 hover:border-red-100 shadow-sm transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isTenantsLoading && <div className="p-24 text-center text-slate-400 font-black tracking-widest uppercase text-[10px] animate-pulse">Synchronizing organizational stream...</div>}
        {!isTenantsLoading && tenants.length === 0 && (
          <div className="p-24 text-center bg-slate-50/50">
            <div className="w-20 h-20 rounded-[2.5rem] bg-white border border-slate-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Building2 className="w-8 h-8 text-slate-200" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">No organizations found</h3>
            <p className="text-slate-400 text-sm font-medium">Provision your first tenant to start managing workspaces.</p>
          </div>
        )}
      </div>
    </div>
  );
}
