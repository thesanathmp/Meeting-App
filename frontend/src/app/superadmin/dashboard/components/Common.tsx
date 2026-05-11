import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

export function StatCard({ label, value, change }: { label: string, value: string, change?: string }) {
  return (
    <div className="bg-white border border-slate-200 p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] space-y-2 sm:space-y-3 shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 group">
      <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</p>
      <div className="flex items-end justify-between">
        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tighter">{value}</h3>

      </div>
    </div>
  );
}

export function ActivityItem({ label, detail, time, color = 'text-slate-800' }: { label: string, detail: string, time: string, color?: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0 group/item">
      <div className="flex flex-col">
        <span className={`${color} font-black text-[11px] tracking-tight`}>{label}</span>
        <span className="text-[10px] text-slate-400 font-bold">{detail}</span>
      </div>
      <span className="text-slate-300 font-black text-[9px] uppercase tracking-widest group-hover/item:text-indigo-400 transition-colors">{time}</span>
    </div>
  );
}

export function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all font-black text-[11px] uppercase tracking-widest group relative overflow-hidden ${active ? 'text-white' : 'text-slate-400 hover:text-slate-800 hover:bg-white'
        }`}>
      {active && (
        <motion.div
          layoutId="activeTabSuper"
          className="absolute inset-0 bg-indigo-600 shadow-xl shadow-indigo-600/20"
          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
        />
      )}
      <div className="relative z-10 flex items-center gap-4">
        {icon}
        {label}
      </div>
    </button>
  );
}
