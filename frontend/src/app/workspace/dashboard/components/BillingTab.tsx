import { useState } from 'react';
import { ShieldCheck, Zap, Crown, Sparkles, ArrowRight, TrendingUp, Users, Star, Shield, Gem, Rocket, Hash, Info, X } from 'lucide-react';
import { FeatureItem } from './Shared';

interface BillingTabProps {
  tenantInfo: any;
  currentPlanName: string;
  members: any[];
  plans: any[];
  fetchTenantInfo: () => void;
  fetchPlans: () => void;
  onUpgrade: (planId: number) => void;
  isUpgrading: boolean;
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

export default function BillingTab({
  tenantInfo,
  currentPlanName,
  members,
  plans,
  fetchTenantInfo,
  fetchPlans,
  onUpgrade,
  isUpgrading
}: BillingTabProps) {
  const [activeInvoice, setActiveInvoice] = useState<any>(null);

  const getIcon = (key: string) => {
    const found = AVAILABLE_ICONS.find(i => i.key === key);
    return found ? found.icon : Hash;
  };

  const handleViewInvoice = (planName: string) => {
    const isINR = tenantInfo?.currency === 'INR';
    const symbol = isINR ? '₹' : '$';
    const priceStr = tenantInfo?.monthly_price 
      ? `${symbol}${Number(tenantInfo.monthly_price).toFixed(2)}`
      : planName === 'pro' ? `${symbol}15.00` : planName === 'enterprise' ? `${symbol}49.00` : `${symbol}0.00`;

    setActiveInvoice({
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date(tenantInfo?.updated_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      planName,
      price: priceStr
    });
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent tracking-tight">
            Billing & Plans
          </h1>
          <p className="text-slate-500 mt-2 text-sm hidden sm:block font-medium">Manage your subscription, organization limits, and resource consumption.</p>
        </div>
      </div>

      {/* Current Plan Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 to-blue-700 border border-indigo-500/20 rounded-[2.5rem] p-6 sm:p-8 md:p-10 relative overflow-hidden group shadow-2xl shadow-indigo-600/20">
          {/* Animated background elements */}
          <div className="absolute top-0 right-0 p-10 opacity-[0.08] group-hover:scale-110 group-hover:rotate-12 transition-all duration-700 hidden sm:block">
            <ShieldCheck className="w-56 h-56 text-white" />
          </div>
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-white/10 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-all duration-700" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/15 backdrop-blur-md text-white text-[10px] font-black uppercase rounded-full tracking-[0.2em] shadow-lg border border-white/10">
              <Sparkles className="w-3.5 h-3.5" />
              Active Subscription
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mt-6 mb-3 uppercase tracking-tighter leading-tight">
              {tenantInfo?.plan_name || (currentPlanName === 'free' ? 'Starter Free' : currentPlanName === 'pro' ? 'Professional' : 'Enterprise')}
            </h2>
            <p className="text-indigo-100 max-w-md leading-relaxed font-medium text-sm sm:text-base">Your workspace is currently utilizing the {tenantInfo?.plan_name || currentPlanName} tier features. Scales beautifully with your team's growth.</p>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-4 mt-8 sm:mt-10">
              <div className="p-5 rounded-3xl bg-white/10 border border-white/10 backdrop-blur-sm group/card hover:bg-white/15 transition-all">
                <p className="text-[10px] font-black text-indigo-200 uppercase mb-2 tracking-[0.15em]">Capacity</p>
                <div className="flex items-baseline gap-1">
                  <p className="text-2xl sm:text-3xl font-black text-white">{tenantInfo?.max_participants || 10}</p>
                  <span className="text-[10px] text-indigo-200 font-bold">users</span>
                </div>
                <p className="text-[9px] text-indigo-200/60 mt-1 font-bold">per meeting</p>
              </div>
              <div className="p-5 rounded-3xl bg-white/10 border border-white/10 backdrop-blur-sm group/card hover:bg-white/15 transition-all">
                <p className="text-[10px] font-black text-indigo-200 uppercase mb-2 tracking-[0.15em]">Duration</p>
                <div className="flex items-baseline gap-1">
                  <p className="text-2xl sm:text-3xl font-black text-white">{tenantInfo?.session_time_limit_mins || 60}</p>
                  <span className="text-[10px] text-indigo-200 font-bold">mins</span>
                </div>
                <p className="text-[9px] text-indigo-200/60 mt-1 font-bold">per session</p>
              </div>
              <div className="p-5 rounded-3xl bg-white/10 border border-white/10 backdrop-blur-sm group/card hover:bg-white/15 transition-all">
                <p className="text-[10px] font-black text-indigo-200 uppercase mb-2 tracking-[0.15em]">Breakouts</p>
                <div className="flex items-baseline gap-1">
                  <p className="text-2xl sm:text-3xl font-black text-white">{tenantInfo?.max_breakout_rooms || 0}</p>
                  <span className="text-[10px] text-indigo-200 font-bold">rooms</span>
                </div>
                <p className="text-[9px] text-indigo-200/60 mt-1 font-bold">per session</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 sm:p-10 flex flex-col justify-between shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              <h3 className="text-xl font-black text-slate-800 tracking-tight">Usage Pulse</h3>
            </div>
            <p className="text-sm text-slate-400 font-medium">Monthly resource consumption</p>
          </div>
          <div className="space-y-6 sm:space-y-8 my-8 sm:my-10">
            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Minutes Streamed</p>
                  <p className="text-lg font-black text-slate-800 mt-0.5">420 <span className="text-xs text-slate-400 font-bold">/ 1000</span></p>
                </div>
                <span className="text-xs font-black text-indigo-600">42%</span>
              </div>
              <div className="h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 w-[42%] rounded-full shadow-sm transition-all duration-1000" />
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Active Seats</p>
                  <p className="text-lg font-black text-slate-800 mt-0.5">{members.length} <span className="text-xs text-slate-400 font-bold">/ {tenantInfo?.total_users_limit || '∞'}</span></p>
                </div>
                <span className="text-xs font-black text-blue-600">{Math.round((members.length / (tenantInfo?.total_users_limit || 10)) * 100)}%</span>
              </div>
              <div className="h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full shadow-sm transition-all duration-1000"
                  style={{ width: `${Math.min(100, (members.length / (tenantInfo?.total_users_limit || 10)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
          <button className="w-full py-4 rounded-2xl border border-slate-200 text-sm font-black text-slate-600 hover:bg-slate-50 hover:text-slate-800 transition-all flex items-center justify-center gap-2 group">
            View Analytics
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Plan Comparison */}
      <div className="space-y-8 pt-6">
        <div className="flex flex-col items-center text-center space-y-2 mb-10">
          <h3 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">Ready to scale up?</h3>
          <p className="text-slate-500 font-medium max-w-xl text-sm sm:text-base px-4">Choose the perfect tier for your growing organization's needs.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {plans.map((plan) => {
            const isActive = tenantInfo?.plan_id === plan.id;
            const isPro = plan.name === 'pro';
            const currentPlan = plans.find(p => p.id === tenantInfo?.plan_id);
            const currentPlanPrice = currentPlan ? Number(currentPlan.monthly_price || 0) : 0;
            const targetPlanPrice = Number(plan.monthly_price || 0);
            const isDowngrade = !isActive && targetPlanPrice < currentPlanPrice;

            const Icon = getIcon(plan.icon_key);
            return (
              <div
                key={plan.id}
                className={`relative p-8 sm:p-10 rounded-[2.5rem] sm:rounded-[3rem] border transition-all duration-500 flex flex-col group ${isActive
                  ? 'bg-indigo-50/50 border-indigo-200 shadow-xl shadow-indigo-500/5'
                  : isPro
                    ? 'bg-white border-slate-200 hover:border-indigo-400 hover:shadow-2xl hover:shadow-indigo-500/10'
                    : 'bg-white border-slate-100 hover:border-slate-300'
                  }`}
              >
                {isActive && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                    <span className="px-5 py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] bg-indigo-500 text-white rounded-full shadow-xl shadow-indigo-500/20 flex items-center gap-2 whitespace-nowrap">
                      Your Current Plan
                    </span>
                  </div>
                )}

                {!isActive && isPro && !isDowngrade && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                    <span className="px-5 py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-full shadow-xl shadow-indigo-600/25">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-6 sm:mb-8 transition-transform group-hover:scale-110 duration-500 ${plan.name === 'free' ? 'bg-slate-100 text-slate-400' :
                  plan.name === 'pro' ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-xl shadow-indigo-600/30' :
                    'bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-xl shadow-blue-600/30'
                  }`}>
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <h4 className="text-xl sm:text-2xl font-black text-slate-800 uppercase tracking-tighter mb-2">{plan.name}</h4>
                <div className="flex flex-col items-baseline gap-0 mb-8 sm:mb-10">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-black text-slate-800 tracking-tighter">
                      {plan.currency === 'INR' ? '₹' : plan.currency === 'EUR' ? '€' : plan.currency === 'GBP' ? '£' : '$'}
                      {plan.monthly_price || '0'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-black tracking-widest uppercase">/ month</span>
                  </div>
                </div>

                <div className="space-y-4 sm:space-y-5 flex-1">
                  <FeatureItem label={`${plan.max_participants || 0} Seat Capacity`} active={isActive || isPro} />
                  <FeatureItem label={`${plan.max_concurrent_meetings || 0} Parallel Rooms`} active={isActive || isPro} />
                  <FeatureItem label={`${plan.max_breakout_rooms || 0} Breakout Rooms`} active={isActive || isPro} />
                  <FeatureItem label={`${plan.session_time_limit_mins || 60} Min Sessions`} active={isActive || isPro} />
                  {plan.name === 'enterprise' && <FeatureItem label="24/7 Priority Support" active={true} />}
                </div>

                <button
                  disabled={isActive || isUpgrading}
                  onClick={() => onUpgrade(plan.id)}
                  className={`group mt-10 sm:mt-12 w-full py-4 sm:py-5 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-3 shadow-sm ${isActive
                    ? 'bg-indigo-100 text-indigo-600 border border-indigo-200 cursor-default'
                    : isDowngrade
                      ? 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200 hover:text-slate-700 active:scale-[0.98]'
                      : 'bg-slate-900 text-white hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/20 active:scale-[0.98] disabled:opacity-50'
                    }`}
                >
                  {isActive 
                    ? 'Currently Active' 
                    : isUpgrading 
                      ? 'Processing...' 
                      : isDowngrade 
                        ? 'Downgrade Plan'
                        : (
                          <>
                            Upgrade Now
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                          </>
                        )
                  }
                </button>
              </div>
            );
          })}
        </div>

        {/* Subscription & Cancellation Policies Disclaimer */}
        <div className="bg-slate-50/80 border border-slate-100 p-8 rounded-[2rem] mt-16 flex flex-col md:flex-row items-start gap-6 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0 shadow-sm border border-indigo-100/50">
            <Info className="w-6 h-6" />
          </div>
          <div className="space-y-4">
            <div>
              <h4 className="text-base font-black text-slate-800 tracking-tight flex items-center gap-2">
                Subscription & Cancellation Terms
              </h4>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-1">Platform Billing Policy</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="space-y-1.5">
                <span className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">⚡ Instant Upgrades</span>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Upgrades take effect immediately upon secure signature validation. New limits on meeting rooms, breakout limits, and capacities are instantly provisioned.
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">📅 Scheduled Downgrades</span>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Downgrades and subscription cancellations are processed at the end of your current 30-day billing cycle. Your premium seat capabilities remain fully active until then.
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">🔒 No-Refund Guarantee</span>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Payments are secure, final, and non-refundable. Subscriptions are rate-limited to one active tier change per billing cycle. For support, reach out to our billing team.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction History Section */}
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 sm:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.02)] mt-12 sm:mt-16">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Invoice & Payment History</h3>
              <p className="text-xs text-slate-400 font-medium mt-1">Review past payments, active plan invoices, and upgrade receipts.</p>
            </div>
            <button className="text-xs font-black text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-4 py-2.5 rounded-xl border border-indigo-100 hover:shadow-sm transition-all flex items-center gap-1.5 self-start sm:self-center">
              Export All Invoices
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                  <th className="py-4 px-6">Billing Date</th>
                  <th className="py-4 px-6">Invoice Number</th>
                  <th className="py-4 px-6">Tier Description</th>
                  <th className="py-4 px-6">Amount Paid</th>
                  <th className="py-4 px-6">Gateway</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 text-xs font-medium">
                <tr className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-6 text-slate-800 font-bold">
                    {new Date(tenantInfo?.updated_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="py-4 px-6 font-mono text-[11px] text-slate-500 uppercase">{`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`}</td>
                  <td className="py-4 px-6">
                    <span className="font-bold text-slate-800 capitalize">{tenantInfo?.plan_name || currentPlanName} Tier</span>
                    <span className="text-[10px] text-indigo-600 font-black ml-2 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>
                  </td>
                  <td className="py-4 px-6 font-black text-slate-800">
                    {tenantInfo?.currency === 'INR' ? '₹' : '$'}
                    {tenantInfo?.monthly_price || (currentPlanName === 'pro' ? '15.00' : currentPlanName === 'enterprise' ? '49.00' : '0.00')}
                  </td>
                  <td className="py-4 px-6 font-black text-slate-400 uppercase tracking-widest text-[9px]">Razorpay Test</td>
                  <td className="py-4 px-6 text-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-100">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Paid
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button 
                      onClick={() => handleViewInvoice(tenantInfo?.plan_name || currentPlanName)} 
                      className="text-xs font-black text-indigo-600 hover:text-indigo-800 bg-transparent hover:underline transition-all"
                    >
                      View Invoice
                    </button>
                  </td>
                </tr>
                {currentPlanName !== 'free' && (
                  <tr className="hover:bg-slate-50/50 transition-colors opacity-70">
                    <td className="py-4 px-6 text-slate-800">Apr 18, 2026</td>
                    <td className="py-4 px-6 font-mono text-[11px] text-slate-500 uppercase">INV-2026-4821</td>
                    <td className="py-4 px-6">Starter Free Tier</td>
                    <td className="py-4 px-6 font-black text-slate-800">$0.00</td>
                    <td className="py-4 px-6 font-black text-slate-400 uppercase tracking-widest text-[9px]">System Onboard</td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[10px] font-black uppercase tracking-wider">
                        Free
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span className="text-[10px] text-slate-400 font-bold">N/A</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Printable Invoice Overlay Modal */}
      {activeInvoice && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
        <div className="bg-white rounded-[2.5rem] border border-slate-200 w-full max-w-xl p-8 sm:p-10 relative shadow-2xl animate-in zoom-in-95 duration-300">
          <button 
            onClick={() => setActiveInvoice(null)}
            className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-700 bg-slate-50 rounded-full transition-all"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Invoice Structure */}
          <div id="printable-invoice" className="space-y-6">
            <div className="flex justify-between items-start border-b border-slate-100 pb-6">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 font-black text-lg tracking-tight uppercase">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                  Meeting Platform
                </div>
                <p className="text-xs text-slate-400 font-medium mt-1">SaaS Billing Department</p>
              </div>
              <div className="text-right">
                <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[9px] font-black uppercase tracking-wider border border-emerald-100">Paid</span>
                <p className="text-xs font-black text-slate-800 mt-2 font-mono">{activeInvoice.invoiceNumber}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-medium text-slate-600">
              <div>
                <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Billed To</p>
                <p className="text-slate-800 font-bold mt-1 capitalize">{tenantInfo?.name || 'Your Workspace'}</p>
                <p className="text-slate-500 mt-0.5">{tenantInfo?.slug || 'workspace'}.platform.com</p>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Date Issued</div>
                <p className="text-slate-800 font-bold mt-1">{activeInvoice.date}</p>
                <p className="text-slate-500 mt-0.5">Gateway: Razorpay Checkout</p>
              </div>
            </div>

            {/* Description list */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden mt-6">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                    <th className="py-3 px-4">Item Description</th>
                    <th className="py-3 px-4 text-right">Quantity</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                  <tr>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-800 capitalize">{activeInvoice.planName} Tier Subscription</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">Per-meeting Capacity: {tenantInfo?.max_participants || 10} users</p>
                    </td>
                    <td className="py-3.5 px-4 text-right">1 Month</td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-800">{activeInvoice.price}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Total Block */}
            <div className="flex justify-end pt-4">
              <div className="w-48 space-y-2 text-xs font-medium text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-800">{activeInvoice.price}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-black">
                  <span className="text-slate-800">Total Charged</span>
                  <span className="text-indigo-600">{activeInvoice.price}</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex gap-3 border-t border-slate-100 pt-6 mt-6">
              <button
                onClick={() => window.print()}
                className="flex-1 py-3 text-center border border-slate-200 hover:bg-slate-50 transition-all font-black text-xs text-slate-600 rounded-xl"
              >
                Print Invoice
              </button>
              <button
                onClick={() => setActiveInvoice(null)}
                className="flex-1 py-3 text-center bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-lg shadow-indigo-600/10 transition-all"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </div>
  );
}
