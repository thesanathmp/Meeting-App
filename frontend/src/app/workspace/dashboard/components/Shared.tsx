import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';


export function FeatureItem({ label, active = true }: { label: string, active?: boolean }) {
  return (
    <div className="flex items-center gap-3 group">
      <div className={`flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center transition-all duration-300 ${active ? 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100' : 'bg-slate-100 text-slate-400'}`}>
        <CheckCircle2 className="w-3.5 h-3.5" />
      </div>
      <span className={`text-sm font-medium ${active ? 'text-slate-600' : 'text-slate-400 line-through'}`}>{label}</span>
    </div>
  );
}

export function NavItem({ 
  icon, 
  label, 
  active = false, 
  onClick, 
  collapsed = false,
  badgeCount = 0,
  hasPulse = false
}: { 
  icon: React.ReactNode, 
  label: string, 
  active?: boolean, 
  onClick?: () => void, 
  collapsed?: boolean,
  badgeCount?: number,
  hasPulse?: boolean
}) {
  return (
    <button
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={`w-full flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-4'} py-3 rounded-2xl transition-all duration-300 font-bold text-sm group relative overflow-hidden ${active
        ? 'text-blue-600 shadow-[0_4px_12px_rgba(37,99,235,0.08)]'
        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
      }`}>
      {active && (
        <>
          <motion.div 
            layoutId="activeTab"
            className="absolute inset-0 bg-blue-500/10 backdrop-blur-xl border border-blue-200/50"
            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
          />
          <motion.div 
            layoutId="activeTabAccent"
            className="absolute left-0 top-3 bottom-3 w-1 bg-blue-600 rounded-r-full shadow-[0_0_8px_rgba(37,99,235,0.4)]"
            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
          />
        </>
      )}
      <span className={`relative z-10 ${active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'} transition-colors duration-300 flex-shrink-0`}>
        {icon}
      </span>
      {!collapsed && (
        <motion.span 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative z-10 tracking-tight whitespace-nowrap"
        >
          {label}
        </motion.span>
      )}

      {/* Expanded Badge or Pulse */}
      {!collapsed && (
        <div className="relative z-10 ml-auto flex items-center justify-end">
          {badgeCount > 0 ? (
            <span className="bg-rose-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-lg shadow-rose-500/25 border border-white/10 animate-pulse">
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          ) : hasPulse ? (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
          ) : null}
        </div>
      )}

      {/* Collapsed Badge or Pulse Overlay */}
      {collapsed && (badgeCount > 0 || hasPulse) && (
        <span className="absolute top-2 right-2 flex h-2.5 w-2.5 z-20">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 border border-white"></span>
        </span>
      )}
    </button>
  );
}

export function StatCard({ label, value, change, color = 'text-slate-500', icon }: { label: string, value: string, change: string, color?: string, icon?: React.ReactNode }) {
  return (
    <div className="group relative bg-white border border-slate-200 p-4 sm:p-6 rounded-2xl space-y-2 sm:space-y-3 overflow-hidden hover:border-indigo-200 transition-all duration-300 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-indigo-500/[0.03] to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="flex items-center justify-between">
        <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
        {icon && <span className="text-slate-300 group-hover:text-indigo-400 transition-colors hidden sm:block">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-2">
        <h3 className="text-xl sm:text-3xl font-black text-slate-800 tracking-tight">{value}</h3>
      </div>
      <div className="flex items-center gap-1.5">
        <span className={`text-[10px] sm:text-xs font-bold ${color} bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100`}>{change}</span>
      </div>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-100 rounded-xl ${className}`}>
      <motion.div
        animate={{
          x: ['-100%', '100%'],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
      />
    </div>
  );
}
