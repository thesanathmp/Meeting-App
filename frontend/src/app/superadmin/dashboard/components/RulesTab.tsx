import React, { useState, useEffect } from 'react';
import { ShieldCheck, Bell, Activity, Settings } from 'lucide-react';
import { toast } from 'sonner';

interface RulesTabProps {
  retentionPolicies: any[];
  handleUpdateRetention: (entity: string, days: number) => void;
  token: string | null;
}

export function RulesTab({ retentionPolicies, handleUpdateRetention, token }: RulesTabProps) {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight">Platform Rules & Policies</h2>
        <p className="text-slate-500 text-sm font-medium">Define global data retention standards that apply across all tenants.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { type: 'audit_logs', label: 'Audit Log Retention', desc: 'How long to keep security and activity logs.', icon: <ShieldCheck className="w-5 h-5" /> },
          { type: 'messaging', label: 'Chat History', desc: 'Message persistence across all channels.', icon: <Bell className="w-5 h-5" /> },
          { type: 'recordings', label: 'Meeting Recordings', desc: 'Retention duration for video/audio files.', icon: <Activity className="w-5 h-5" /> },
          { type: 'notifications', label: 'In-App Notifications', desc: 'Cleanup period for system alerts.', icon: <Settings className="w-5 h-5" /> },
        ].map(item => (
          <RetentionCard 
            key={item.type} 
            item={item} 
            policy={retentionPolicies.find(p => p.entity_type === item.type) || { retention_days: 365 }}
            onUpdate={handleUpdateRetention}
          />
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="max-w-md">
          <h3 className="text-xl font-black text-white tracking-tight">Manual Purge Trigger</h3>
          <p className="text-slate-400 text-sm mt-2 font-medium">Force an immediate execution of the retention cleanup worker. This process cannot be undone.</p>
        </div>
        <button
          onClick={async () => {
            if (!confirm('Execute manual purge cycle now?')) return;
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/retention/purge`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) toast.success('Purge cycle executed successfully');
            else toast.error('Purge cycle failed');
          }}
          className="whitespace-nowrap px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-sm transition-all shadow-xl shadow-red-600/20 active:scale-[0.98] uppercase tracking-widest"
        >
          Initialize Cleanup
        </button>
      </div>
    </div>
  );
}

function RetentionCard({ item, policy, onUpdate }: { item: any, policy: any, onUpdate: any }) {
  const [localDays, setLocalDays] = useState(policy.retention_days);

  // Sync local state if policy changes from external refresh
  useEffect(() => {
    setLocalDays(policy.retention_days);
  }, [policy.retention_days]);

  return (
    <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl transition-all border-b-4 border-b-indigo-500/10">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
          {item.icon}
        </div>
        <div>
          <h3 className="font-black text-slate-800 text-lg tracking-tight">{item.label}</h3>
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-0.5">Platform Standard</p>
        </div>
      </div>

      <p className="text-sm text-slate-500 mb-8 font-medium">{item.desc}</p>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Retention Days</label>
          <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100">{localDays} Days</span>
        </div>
        <input
          type="range"
          min="1"
          max="3650"
          value={localDays}
          onChange={(e) => setLocalDays(parseInt(e.target.value))}
          onMouseUp={() => localDays !== policy.retention_days && onUpdate(item.type, localDays)}
          onTouchEnd={() => localDays !== policy.retention_days && onUpdate(item.type, localDays)}
          onKeyUp={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              onUpdate(item.type, localDays);
            }
          }}
          className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <div className="flex justify-between text-[10px] text-slate-400 font-black">
          <span>1 DAY</span>
          <span>10 YEARS</span>
        </div>
      </div>
    </div>
  );
}
