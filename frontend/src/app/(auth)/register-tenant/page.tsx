'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Building2, Globe, User, Lock, Loader2, AlertCircle, CheckCircle2, ShieldCheck, Zap, Crown } from 'lucide-react';
import { useEffect } from 'react';

export default function RegisterTenantPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  
  const [formData, setFormData] = useState({
    companyName: '',
    domainName: '',
    adminName: '',
    password: '',
  });
  
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>('free');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`);
        const data = await response.json();
        if (data.success) {
          setPlans(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch plans:', err);
      }
    };
    fetchPlans();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register-tenant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          planName: selectedPlan
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        // After 2 seconds, log them in automatically and redirect to their new dashboard
        setTimeout(() => {
          setAuth(data.data.token, data.data.user);
          router.push('/workspace/dashboard');
        }, 2000);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err) {
      setError('Connection failed. Please ensure the backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-slate-950">
        <div className="text-center space-y-4 animate-in zoom-in-95 duration-500">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20 shadow-[0_0_30px_-5px_rgba(34,197,94,0.3)]">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-3xl font-bold text-white">Setup Complete!</h1>
          <p className="text-slate-400 max-w-sm mx-auto">
            Your workspace <span className="text-blue-400 font-semibold">{formData.domainName}.meetingapp.com</span> is ready. Redirecting you now...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-slate-950">
      {/* Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-2xl px-4">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-white mb-3">Scale Your Vision</h1>
          <p className="text-slate-400 text-lg">Initialize your private organization workspace in seconds</p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 p-8 md:p-12 rounded-[2.5rem] shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Organization Info */}
              <div className="space-y-6">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-widest ml-1">Workspace Details</h3>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300 ml-1">Company Name</label>
                  <div className="relative group">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      name="companyName"
                      required
                      value={formData.companyName}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all font-medium"
                      placeholder="e.g. Saanvi Technologies"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300 ml-1">Workspace URL</label>
                  <div className="relative group">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      name="domainName"
                      required
                      value={formData.domainName}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 pl-12 pr-32 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all font-medium"
                      placeholder="saanvi"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 text-sm font-mono pointer-events-none">
                      .meetingapp.com
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Info */}
              <div className="space-y-6">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-widest ml-1">Admin Profile</h3>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300 ml-1">Full Name</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      name="adminName"
                      required
                      value={formData.adminName}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all font-medium"
                      placeholder="Enter your name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300 ml-1">Admin Password</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      name="password"
                      type="password"
                      required
                      value={formData.password}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all font-medium"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Plan Selection */}
            <div className="space-y-6">
              <div className="flex items-center justify-between ml-1">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-widest">Select Your Tier</h3>
                <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full font-bold border border-blue-500/20">ANNUAL BILLING: -20%</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.length > 0 ? (
                  plans.map((plan) => {
                    // Hardcoded fallback prices for visual excellence if not in DB
                    const prices: any = { free: 0, pro: 19, enterprise: 99 };
                    const price = plan.price_monthly ?? prices[plan.name] ?? 0;

                    return (
                      <div 
                        key={plan.id}
                        onClick={() => setSelectedPlan(plan.name)}
                        className={`relative cursor-pointer p-6 rounded-[2rem] border transition-all duration-500 flex flex-col items-center text-center space-y-3 group ${
                          selectedPlan === plan.name 
                          ? 'bg-blue-600/10 border-blue-500 shadow-[0_20px_50px_-15px_rgba(59,130,246,0.3)] scale-[1.02] z-10' 
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700 hover:bg-slate-900/40'
                        }`}
                      >
                        {selectedPlan === plan.name && (
                          <div className="absolute -top-2 -right-2 bg-blue-500 text-white rounded-full p-1.5 shadow-lg animate-in zoom-in-50">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                        )}
                        
                        <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center transition-all duration-500 ${
                          selectedPlan === plan.name 
                          ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20 rotate-6' 
                          : 'bg-slate-900 text-slate-500 group-hover:text-slate-300'
                        }`}>
                          {plan.name === 'free' && <Zap className="w-7 h-7" />}
                          {plan.name === 'pro' && <ShieldCheck className="w-7 h-7" />}
                          {plan.name === 'enterprise' && <Crown className="w-7 h-7" />}
                        </div>

                        <div>
                          <h4 className="font-bold text-white uppercase tracking-[0.2em] text-[10px] mb-1">{plan.name}</h4>
                          <div className="flex flex-col gap-0.5">
                            <p className="text-[11px] text-slate-400 font-medium">{plan.max_participants || 0} Max Participants</p>
                            <p className="text-[11px] text-slate-500">{plan.display_name || 'Global workspace tier'}</p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/50 w-full mt-2">
                           <span className="text-2xl font-black text-white">${plan.price_tier === 'pro' ? '19' : plan.price_tier === 'enterprise' ? '99' : '0'}</span>
                           <span className="text-[10px] text-slate-500 font-bold ml-1 tracking-tighter">/MONTH</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-3 py-16 flex flex-col items-center justify-center bg-slate-950/50 border border-dashed border-slate-800 rounded-[2.5rem]">
                    <Loader2 className="w-8 h-8 text-blue-500/40 animate-spin mb-3" />
                    <p className="text-slate-600 text-sm font-medium">Synchronizing plan tiers...</p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-800 disabled:cursor-not-allowed text-white font-bold py-5 rounded-3xl shadow-[0_10px_40px_-10px_rgba(37,99,235,0.4)] transition-all active:scale-[0.99] flex items-center justify-center gap-3 text-lg"
            >
              {isLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-white/50" />
              ) : (
                <>
                  <CheckCircle2 className="w-6 h-6" />
                  Create My Workspace
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-slate-500 text-sm">
            By clicking create, you agree to our <button className="underline decoration-slate-700 hover:text-slate-400">Terms of Service</button> and <button className="underline decoration-slate-700 hover:text-slate-400">Privacy Policy</button>.
          </p>
        </div>
      </div>
    </div>
  );
}
