'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Lock, Mail, Loader2, Eye, EyeOff, User, CheckCircle2, ArrowLeft, Send, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import Lottie from 'lottie-react';
import { io, Socket } from 'socket.io-client';
import loginAnimation from '../../../../public/Login.json';

function SignInContent() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const searchParams = useSearchParams();
  const guestToken = searchParams?.get('guest_token');
  const isGuestMode = !!guestToken;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [guestName, setGuestName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successUser, setSuccessUser] = useState<{ name: string } | null>(null);
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [isWaitingRoom, setIsWaitingRoom] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && navigator) {
      const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
      const isInApp = /FBAN|FBAV|Instagram|Twitter|Slack|Gmail|Line|MicroMessenger|WhatsApp|WorkChat/i.test(ua);
      setIsInAppBrowser(isInApp);
    }
  }, []);

  // Load remembered email on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = localStorage.getItem('remembered_email');
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await response.json();

      if (data.success) {
        if (data.data.user.role === 'superadmin') {
          toast.error('Access Restricted. Superadmins must use the dedicated SuperAdmin Portal.');
          router.push('/superadmin/login');
          return;
        }

        // Save or remove the email persistence based on the Remember Me preference
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }

        setAuth(data.data.token, data.data.user);
        setSuccessUser(data.data.user);
        setIsSuccess(true);

        setTimeout(() => {
          const workspaceRoles = ['tenant_admin', 'host', 'member'];
          if (workspaceRoles.includes(data.data.user.role)) {
            router.replace('/workspace/dashboard');
          } else {
            router.replace('/');
          }
        }, 1500);
      } else {
        toast.error(data.message || 'Login failed');
      }
    } catch (err) {
      toast.error('Connection failed. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/guest/${guestToken}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: guestName }),
      });

      const data = await response.json();

      if (data.success) {
        if (data.data.waitingRoom) {
          setIsWaitingRoom(true);
          // Calculate socket URL correctly based on API URL
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
          const socketUrl = apiUrl.replace('/api/v1', '');
          const socket = io(socketUrl);
          socketRef.current = socket;

          socket.on('connect', () => {
            socket.emit('guest-join-waiting-room', {
              meeting_id: data.data.meeting_id,
              temp_user_id: data.data.temp_user_id,
              name: data.data.name,
              token: data.data.token
            });
          });

          socket.on('guest-admitted', (admitData: any) => {
            socket.disconnect();
            const guestUser = {
              id: String(admitData.participant.user_id),
              name: admitData.participant.name,
              email: '',
              role: 'guest',
              tenantId: String(admitData.participant.tenant_id)
            };
            setAuth(admitData.token, guestUser);
            setSuccessUser(guestUser);
            setIsWaitingRoom(false);
            setIsSuccess(true);

            setTimeout(() => {
              router.replace(`/meeting?id=${admitData.meeting.id}`);
            }, 1500);
          });

          socket.on('guest-denied', (denyData: any) => {
            socket.disconnect();
            setIsWaitingRoom(false);
            setIsLoading(false);
            toast.error(denyData?.reason || 'The host denied your entry to the meeting.');
          });
          
          return;
        }

        const guestUser = {
          id: String(data.data.participant.user_id),
          name: data.data.participant.name,
          email: '',
          role: 'guest',
          tenantId: String(data.data.participant.tenant_id)
        };
        setAuth(data.data.token, guestUser);
        setSuccessUser(guestUser);
        setIsSuccess(true);

        setTimeout(() => {
          router.replace(`/meeting?id=${data.data.meeting.id}`);
        }, 1500);
      } else {
        toast.error(data.message || 'Failed to join as guest');
        setIsLoading(false);
      }
    } catch (err) {
      toast.error('Connection failed. Is the backend running?');
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    if (isGuestMode) {
      handleGuestJoin(e);
    } else {
      handleLogin(e);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsForgotLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setForgotSent(true);
        toast.success('Reset link sent! Check your inbox.');
      } else {
        toast.error(data.message || 'Something went wrong');
      }
    } catch {
      toast.error('Connection failed. Is the backend running?');
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] relative overflow-hidden">

      {/* LEFT SIDE - COVER IMAGE (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-[55%] relative items-center justify-center bg-slate-950 overflow-hidden">

        {/* Lottie Animation instead of static image */}
        <div className="absolute inset-0 w-full h-full flex items-center justify-center px-12 z-0">
          <Lottie
            animationData={loginAnimation}
            loop={true}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        {/* Decorative elements */}

        <div className="absolute bottom-16 left-16 right-16 z-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight">
              Connect. <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Collaborate.</span> <br />Create.
            </h2>
            <p className="text-slate-200 text-lg max-w-lg leading-relaxed font-medium bg-white/10 backdrop-blur-lg border border-white/20 p-6 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
              Experience enterprise-grade video meetings with crystal clear audio, seamless screen sharing, and real-time interactive whiteboarding.
            </p>
          </motion.div>
        </div>
      </div>

      {/* RIGHT SIDE - LOGIN CONTAINER */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 lg:p-12 relative z-20 w-full lg:w-[45%] h-full">

        {/* Subtle Light Mesh Background for Login Area */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
          <motion.div
            animate={{
              x: [0, 30, 0],
              y: [0, -20, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] rounded-full bg-blue-100/50 blur-[120px]"
          />
          <motion.div
            animate={{
              x: [0, -30, 0],
              y: [0, 20, 0],
              scale: [1, 1.2, 1],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-100/40 blur-[120px]"
          />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 0.5px, transparent 0.5px)', backgroundSize: '24px 24px' }} />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[440px] transform translate-y-10"
        >
          <AnimatePresence mode="wait">
            {isWaitingRoom ? (
              <motion.div
                key="waiting-room"
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex flex-col items-center justify-center space-y-8 text-center p-8 bg-white/80 backdrop-blur-3xl border border-slate-200 rounded-[2.5rem] shadow-xl"
              >
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-100 animate-[spin_3s_linear_infinite]" />
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <User className="w-8 h-8 text-indigo-600" />
                  </div>
                </div>
                <div className="space-y-3">
                  <h2 className="text-3xl font-extrabold text-slate-800">Waiting Room</h2>
                  <p className="text-slate-500 font-medium max-w-[250px] mx-auto">
                    Please wait, the meeting host will let you in soon.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsWaitingRoom(false);
                    setIsLoading(false);
                    if (socketRef.current) socketRef.current.disconnect();
                  }}
                  className="text-sm font-bold text-slate-400 hover:text-slate-600 uppercase tracking-wider"
                >
                  Cancel
                </button>
              </motion.div>
            ) : !isSuccess ? (
              <motion.div
                key="login-form"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, filter: "blur(15px)" }}
                transition={{ duration: 0.5 }}
              >
                <div className="mb-10 text-center">
                  <motion.h1
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-4xl font-extrabold tracking-tight text-slate-800 mb-3"
                  >
                    {isForgotMode ? 'Reset Password' : isGuestMode ? 'Join Meeting' : 'Welcome Back'}
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-slate-500 text-lg"
                  >
                    {isForgotMode ? 'Enter your email to receive a reset link' : isGuestMode ? 'Step into the workspace' : 'Ready for your next session?'}
                  </motion.p>
                </div>

                <div className="bg-white/80 backdrop-blur-3xl border border-slate-200 p-10 rounded-[2.5rem] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)] relative overflow-hidden group">
                  {isInAppBrowser && (
                    <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex flex-col gap-2 relative z-20">
                      <div className="flex items-center gap-2 text-amber-600 font-bold text-sm">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                        <span>In-App Browser Detected</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">
                        You opened this link inside an email app's preview screen. These internal browsers often block camera & microphone access.
                      </p>
                      <p className="text-xs text-indigo-600 font-bold">
                        👉 Tap the menu icon in the corner (<b>···</b> or safari compass) and select <b>"Open in Chrome/Safari"</b>.
                      </p>
                    </div>
                  )}
                  <AnimatePresence mode="wait">
                    {isForgotMode ? (
                      <motion.div
                        key="forgot-form"
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ duration: 0.3 }}
                      >
                        {!forgotSent ? (
                          <form onSubmit={handleForgotPassword} className="space-y-7 relative z-10">
                            <div className="space-y-2.5">
                              <label className="text-[11px] uppercase font-bold text-slate-400 ml-1 tracking-[0.15em]">Email Address</label>
                              <div className="relative group/input">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within/input:text-indigo-600 transition-colors" />
                                <input
                                  type="email"
                                  required
                                  value={forgotEmail}
                                  onChange={(e) => setForgotEmail(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all text-base"
                                  placeholder="name@example.com"
                                />
                              </div>
                            </div>

                            <motion.button
                              whileHover={{ scale: 1.01, translateY: -2 }}
                              whileTap={{ scale: 0.98 }}
                              type="submit"
                              disabled={isForgotLoading}
                              className="group w-full relative h-[60px] overflow-hidden rounded-2xl bg-indigo-600 text-white font-bold text-lg shadow-[0_10px_30px_-10px_rgba(79,70,229,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 group-hover:scale-110 transition-transform duration-500" />
                              <div className="relative z-10 flex items-center justify-center gap-3">
                                {isForgotLoading ? (
                                  <Loader2 className="w-6 h-6 animate-spin" />
                                ) : (
                                  <>
                                    <Send className="w-5 h-5" />
                                    <span>Send Reset Link</span>
                                  </>
                                )}
                              </div>
                            </motion.button>

                            <button
                              type="button"
                              onClick={() => { setIsForgotMode(false); setForgotEmail(''); }}
                              className="w-full flex items-center justify-center gap-2 text-slate-500 hover:text-indigo-600 transition-colors text-sm font-medium mt-4"
                            >
                              <ArrowLeft className="w-4 h-4" />
                              Back to Login
                            </button>
                          </form>
                        ) : (
                          <div className="text-center space-y-6 py-4">
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', damping: 12 }}
                              className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto"
                            >
                              <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                            </motion.div>
                            <div>
                              <h3 className="text-xl font-bold text-slate-800 mb-2">Check your inbox</h3>
                              <p className="text-slate-500 text-sm leading-relaxed">
                                If an account exists for <span className="font-semibold text-slate-700">{forgotEmail}</span>, we&apos;ve sent a password reset link.
                              </p>
                            </div>
                            <button
                              onClick={() => { setIsForgotMode(false); setForgotSent(false); setForgotEmail(''); }}
                              className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 transition-colors text-sm font-semibold"
                            >
                              <ArrowLeft className="w-4 h-4" />
                              Return to Login
                            </button>
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key="login-form"
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        transition={{ duration: 0.3 }}
                      >
                        <form onSubmit={handleSubmit} className="space-y-7 relative z-10">
                          {isGuestMode ? (
                            <div className="space-y-2.5">
                              <label className="text-[11px] uppercase font-bold text-slate-400 ml-1 tracking-[0.15em]">Identity</label>
                              <div className="relative group/input">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within/input:text-indigo-600 transition-colors" />
                                <input
                                  type="text"
                                  required
                                  value={guestName}
                                  onChange={(e) => setGuestName(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all text-base"
                                  placeholder="What should we call you?"
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="space-y-2.5">
                                <label className="text-[11px] uppercase font-bold text-slate-400 ml-1 tracking-[0.15em]">Account</label>
                                <div className="relative group/input">
                                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within/input:text-indigo-600 transition-colors" />
                                  <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all text-base"
                                    placeholder="name@example.com"
                                  />
                                </div>
                              </div>

                              <div className="space-y-2.5">
                                <div className="flex justify-between items-center ml-1">
                                  <label className="text-[11px] uppercase font-bold text-slate-400 tracking-[0.15em]">Password</label>
                                  <button
                                    type="button"
                                    onClick={() => setIsForgotMode(true)}
                                    className="text-[11px] uppercase font-bold text-indigo-500 hover:text-indigo-700 tracking-[0.15em] transition-colors"
                                  >
                                    Forgot?
                                  </button>
                                </div>
                                <div className="relative group/input">
                                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within/input:text-indigo-600 transition-colors" />
                                  <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-12 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all text-base font-mono"
                                    placeholder="••••••••"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
                                  >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center space-x-2 ml-1 mt-1">
                                <input
                                  type="checkbox"
                                  id="rememberMe"
                                  checked={rememberMe}
                                  onChange={(e) => setRememberMe(e.target.checked)}
                                  className="w-4 h-4 text-indigo-600 bg-slate-50 border-slate-200 rounded focus:ring-indigo-500 transition-all cursor-pointer"
                                />
                                <label
                                  htmlFor="rememberMe"
                                  className="text-[11px] uppercase font-bold text-slate-400 tracking-[0.15em] cursor-pointer hover:text-indigo-600 transition-colors"
                                >
                                  Remember Me
                                </label>
                              </div>
                            </>
                          )}

                          <motion.button
                            whileHover={{ scale: 1.01, translateY: -2 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={isLoading}
                            className="group w-full relative h-[60px] overflow-hidden rounded-2xl bg-indigo-600 text-white font-bold text-lg shadow-[0_10px_30px_-10px_rgba(79,70,229,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 group-hover:scale-110 transition-transform duration-500" />
                            <div className="relative z-10 flex items-center justify-center gap-3">
                              {isLoading ? (
                                <Loader2 className="w-6 h-6 animate-spin" />
                              ) : (
                                <>
                                  <span>{isGuestMode ? 'Step Inside' : 'Login'}</span>
                                  <CheckCircle2 className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                                </>
                              )}
                            </div>
                          </motion.button>
                        </form>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {!isGuestMode && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="mt-8 text-center text-slate-500 text-sm"
                  >
                  </motion.p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="success-state"
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", damping: 15, stiffness: 200 }}
                className="flex flex-col items-center justify-center space-y-8 text-center"
              >
                <div className="relative">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 12, stiffness: 200, delay: 0.1 }}
                    className="w-32 h-32 rounded-[3rem] bg-indigo-50 border border-indigo-100 flex items-center justify-center relative overflow-hidden"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-transparent"
                    />
                    <CheckCircle2 className="w-16 h-16 text-indigo-600 relative z-10" />
                  </motion.div>

                  <motion.div
                    animate={{ scale: [1, 1.4], opacity: [0.3, 0] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="absolute inset-0 rounded-full bg-indigo-500/20"
                  />
                </div>

                <div className="space-y-3">
                  <motion.h2
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-5xl font-black text-slate-800 tracking-tight"
                  >
                    Welcome, {successUser?.name.split(' ')[0]}!
                  </motion.h2>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-slate-500 text-xl font-medium"
                  >
                    Preparing your workspace experience...
                  </motion.p>
                </div>

                <div className="w-full max-w-[280px] space-y-3">
                  <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 tracking-widest px-1">
                    <span>Authorizing</span>
                    <span>100%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 1.2, ease: "easeInOut" }}
                      className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.3)]"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    }>
      <SignInContent />
    </Suspense>
  );
}
