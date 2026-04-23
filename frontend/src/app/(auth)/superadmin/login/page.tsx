'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { ShieldAlert, Mail, Lock, Loader2, AlertCircle, ChevronRight, Activity, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSuperAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        if (data.data.user.role !== 'superadmin') {
          toast.error('Access Denied: This portal is reserved for Platform Superadmins.');
          setIsLoading(false);
          return;
        }

        toast.success(`Welcome back, ${data.data.user.name}`);
        setAuth(data.data.token, data.data.user);
        router.push('/superadmin/dashboard');
      } else {
        toast.error(data.message || 'Invalid administrative credentials');
      }
    } catch (err) {
      toast.error('System Offline: Could not reach the authentication server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#050505] text-slate-200 selection:bg-indigo-500/30">
      <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
        <div className="max-w-md w-full space-y-8 relative z-10 bg-white/[0.04] backdrop-blur-3xl border border-white/20 p-8 sm:p-10 rounded-[2rem] shadow-[0_0_80px_-15px_rgba(79,70,229,0.15)]">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4 text-[10px]">
              <ShieldAlert className="w-3 h-3" />
              SUPERADMIN AUTHORIZATION REQUIRED
            </div>
            <h1 className="text-4xl font-extrabold text-white tracking-tight">Login</h1>
            <p className="text-slate-500">Enter your master credentials to establish a secure session.</p>
          </div>

          <form onSubmit={handleSuperAdminLogin} className="space-y-6 pt-4">

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 ml-1 tracking-widest">Login ID</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-white/5 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none focus:border-indigo-500/50 transition-all font-mono text-sm"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 ml-1 tracking-widest">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-white/5 rounded-xl py-3.5 pl-12 pr-12 text-white outline-none focus:border-indigo-500/50 transition-all font-mono text-sm"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-indigo-400 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-600/10 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Log In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
