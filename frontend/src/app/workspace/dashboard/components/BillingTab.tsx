import React from 'react';
import { ShieldCheck, Zap, Crown, Sparkles, ArrowRight } from 'lucide-react';
import { FeatureItem } from './Shared';

interface BillingTabProps {
  tenantInfo: any;
  currentPlanName: string;
  members: any[];
  plans: any[];
  fetchTenantInfo: () => void;
  fetchPlans: () => void;
}

export default function BillingTab({
  tenantInfo,
  currentPlanName,
  members,
  plans,
  fetchTenantInfo,
  fetchPlans
}: BillingTabProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tight">
            Billing & Plans
          </h1>
          <p className="text-slate-500 mt-1 text-sm hidden sm:block">Manage your subscription and organization resource limits.</p>
        </div>
      </div>

      {/* Current Plan Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600/20 via-blue-600/10 to-purple-600/5 border border-blue-500/20 rounded-2xl sm:rounded-3xl p-5 sm:p-8 relative overflow-hidden group">
          {/* Animated background elements */}
          <div className="absolute top-0 right-0 p-8 opacity-[0.07] group-hover:scale-110 group-hover:opacity-[0.12] transition-all duration-700">
            <ShieldCheck className="w-40 h-40 text-white" />
          </div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-blue-600/10 to-transparent rounded-tr-full opacity-0 group-hover:opacity-100 transition-all duration-700" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-[10px] font-black uppercase rounded-full tracking-widest shadow-lg shadow-blue-500/25">
              <Sparkles className="w-3 h-3" />
              Active Plan
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white mt-4 mb-2 uppercase tracking-tighter">
              {tenantInfo?.plan_name || (currentPlanName === 'free' ? 'Starter Free' : currentPlanName === 'pro' ? 'Professional' : 'Enterprise')}
            </h2>
            <p className="text-slate-400 max-w-md leading-relaxed">Your workspace is currently utilizing the {tenantInfo?.plan_name || currentPlanName} tier features. Upgrade to unlock advanced moderation and larger meetings.</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 mt-6 sm:mt-10">
              <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/[0.04] border border-white/[0.06]">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-2 tracking-widest">Participants</p>
                <p className="text-2xl font-bold text-white">{tenantInfo?.max_participants || 10}</p>
                <p className="text-[10px] text-slate-500 mt-1">per meeting</p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/[0.04] border border-white/[0.06]">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-2 tracking-widest">Duration</p>
                <p className="text-2xl font-bold text-white">{tenantInfo?.session_time_limit_mins || 60}</p>
                <p className="text-[10px] text-slate-500 mt-1">minutes max</p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/[0.04] border border-white/[0.06]">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-2 tracking-widest">Concurrency</p>
                <p className="text-2xl font-bold text-white">{tenantInfo?.max_concurrent_meetings || 1}</p>
                <p className="text-[10px] text-slate-500 mt-1">simultaneous</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-900/80 border border-slate-800/80 rounded-2xl sm:rounded-3xl p-5 sm:p-8 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-1">Usage Summary</h3>
            <p className="text-sm text-slate-500">Current month consumption</p>
          </div>
          <div className="space-y-5 my-8">
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-slate-400">Minutes Used</span>
                <span className="text-white">420 / 1000</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 w-[42%] rounded-full transition-all duration-1000" />
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-slate-400">Active Users</span>
                <span className="text-white">{members.length} / {tenantInfo?.total_users_limit || '∞'}</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (members.length / (tenantInfo?.total_users_limit || 10)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
          <button className="w-full py-3 rounded-xl border border-slate-800 text-sm font-bold text-white hover:bg-white/[0.03] hover:border-slate-700 transition-all">
            View detailed usage
          </button>
        </div>
      </div>

      {/* Plan Comparison */}
      <div className="space-y-6 pt-4">
        <h3 className="text-xl font-bold text-white">Available Upgrades</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {plans.map((plan) => {
            const isActive = currentPlanName === plan.name;
            const isPro = plan.name === 'pro';
            return (
              <div
                key={plan.id}
                className={`relative p-8 rounded-[2rem] border transition-all duration-500 flex flex-col ${isActive
                  ? 'bg-gradient-to-br from-blue-600/10 to-indigo-600/5 border-blue-500/40 shadow-xl shadow-blue-500/5'
                  : isPro
                    ? 'bg-gradient-to-br from-slate-900 to-slate-900/80 border-slate-700 hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/5'
                    : 'bg-gradient-to-br from-slate-900/50 to-slate-950/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                {isPro && !isActive && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="px-3 py-1 text-[9px] font-black uppercase tracking-widest bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full shadow-lg shadow-blue-600/25">
                      Popular
                    </span>
                  </div>
                )}

                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${plan.name === 'free' ? 'bg-slate-800 text-slate-400' :
                  plan.name === 'pro' ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/30' :
                    'bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/30'
                }`}>
                  {plan.name === 'free' && <Zap className="w-6 h-6" />}
                  {plan.name === 'pro' && <ShieldCheck className="w-6 h-6" />}
                  {plan.name === 'enterprise' && <Crown className="w-6 h-6" />}
                </div>

                <h4 className="text-lg font-black text-white uppercase tracking-tighter mb-1">{plan.name}</h4>
                <div className="flex items-baseline gap-1 mb-8">
                  <span className="text-4xl font-bold text-white">${plan.price_tier === 'pro' ? '19' : plan.price_tier === 'enterprise' ? '99' : '0'}</span>
                  <span className="text-xs text-slate-500 font-bold tracking-widest uppercase">/mo</span>
                </div>

                <div className="space-y-4 flex-1">
                  <FeatureItem label={`${plan.max_participants || 0} Participants`} />
                  <FeatureItem label={`${plan.max_concurrent_meetings || 0} Concurrent Meetings`} />
                  <FeatureItem label={plan.display_name || "Global workspace tier"} />
                  <FeatureItem label={`${plan.session_time_limit_mins || 60} Min Duration`} />
                </div>

                <button
                  disabled={isActive}
                  className={`group mt-10 w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${isActive
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 cursor-default'
                    : 'bg-white text-black hover:bg-slate-100 shadow-lg shadow-white/5 hover:shadow-white/10'
                  }`}
                >
                  {isActive ? 'Current Plan' : (
                    <>
                      Upgrade Workspace
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
