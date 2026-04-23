import React from 'react';
import { CheckCircle2, TrendingUp } from 'lucide-react';

export function FeatureItem({ label, active = true }: { label: string, active?: boolean }) {
  return (
    <div className="flex items-center gap-3 group">
      <div className={`flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center transition-all duration-300 ${active ? 'bg-blue-500/15 text-blue-400 group-hover:bg-blue-500/25' : 'bg-slate-800 text-slate-600'}`}>
        <CheckCircle2 className="w-3.5 h-3.5" />
      </div>
      <span className={`text-sm ${active ? 'text-slate-300' : 'text-slate-600 line-through'}`}>{label}</span>
    </div>
  );
}

export function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 font-medium text-sm group relative overflow-hidden ${active
        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25'
        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
      }`}>
      {active && <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent" />}
      <span className={`relative z-10 ${active ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'} transition-colors duration-200`}>
        {icon}
      </span>
      <span className="relative z-10">{label}</span>
    </button>
  );
}

export function StatCard({ label, value, change, color = 'text-slate-500', icon }: { label: string, value: string, change: string, color?: string, icon?: React.ReactNode }) {
  return (
    <div className="group relative bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 p-4 sm:p-6 rounded-xl sm:rounded-2xl space-y-2 sm:space-y-3 overflow-hidden hover:border-slate-700/80 transition-all duration-300">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-500/[0.03] to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="flex items-center justify-between">
        <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
        {icon && <span className="text-slate-600 group-hover:text-slate-500 transition-colors hidden sm:block">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-2">
        <h3 className="text-xl sm:text-3xl font-bold text-white tracking-tight">{value}</h3>
      </div>
      <div className="flex items-center gap-1.5">
        <span className={`text-[10px] sm:text-xs font-medium ${color}`}>{change}</span>
      </div>
    </div>
  );
}
