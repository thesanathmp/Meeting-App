"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { authenticatedFetch } from "@/lib/api";
import { Video, Keyboard, PlusCircle, User, LogOut, ArrowRight, Shield, Globe, Zap, Users } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";
import ScheduleMeetingModal from "@/components/meeting/ScheduleMeetingModal";
import { motion, AnimatePresence } from "framer-motion";
import ParticlesBackground from "@/components/ParticlesBackground";

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user, logout, token } = useAuthStore();
  const [meetingCode, setMeetingCode] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = (date: Date) => {
    const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const dayName = date.toLocaleDateString([], { weekday: 'short' });
    const day = date.getDate();
    const month = date.toLocaleDateString([], { month: 'short' });
    return `${time} ${dayName} ${day} ${month}`;
  };

  // Schedule Meeting State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (meetingCode.trim()) {
      router.push(`/meeting?id=${meetingCode.trim()}`);
    }
  };

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: "easeOut" }
  };

  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-white selection:bg-blue-500/30 overflow-x-hidden relative">
      <ParticlesBackground />
      {/* Background Mesh Gradients */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.1, 0.15, 0.1]
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/10 blur-[120px] mix-blend-screen"
        />
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.12, 0.1]
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/10 blur-[120px] mix-blend-screen"
        />
        <div className="absolute top-[40%] left-[60%] w-[30%] h-[30%] rounded-full bg-indigo-600/5 blur-[100px] mix-blend-screen" />
      </div>

      {/* Header */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl sticky top-0 z-50"
      >
        <div className="flex items-center gap-2">
          <motion.div
            whileHover={{ rotate: 15 }}
            className="bg-blue-600 p-1.5 rounded-lg"
          >
            <Video className="w-5 h-5 text-white" />
          </motion.div>
          <span className="text-lg sm:text-xl font-bold tracking-tight">MeetingApp</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
            <span className="text-[14px] font-medium text-slate-400 tracking-wider uppercase whitespace-nowrap">
              {formatDateTime(currentTime)}
            </span>
          </div>
          {isAuthenticated ? (
            <div className="flex items-center gap-2 sm:gap-4">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-sm font-medium"
              >
                <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <span className="hidden sm:inline">{user?.name}</span>
              </motion.div>
              <button
                onClick={logout}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-all"
                title="Log Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push('/sign-in')}
              className="text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </motion.button>
          )}
        </div>
      </motion.nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-start pt-12 sm:pt-24 px-4 sm:px-6 relative z-10 w-full max-w-7xl mx-auto">

        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="w-full text-center space-y-4 sm:space-y-6 relative mb-10 sm:mb-16"
        >

          <motion.h1
            variants={fadeInUp}
            className="text-3xl sm:text-5xl md:text-7xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-slate-400 leading-[1.1]"
          >
            Video meetings for <br className="hidden sm:block" /> everyone, everywhere.
          </motion.h1>
          <motion.p
            variants={fadeInUp}
            className="text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed"
          >
            Connect, collaborate, and celebrate from anywhere with crystal-clear video conferencing.
          </motion.p>

          {isAuthenticated ? (
            <motion.div
              variants={fadeInUp}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8"
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsScheduleModalOpen(true)}
                className="group flex items-center justify-center gap-3 bg-white text-black px-6 sm:px-8 py-3.5 sm:py-4 rounded-full font-bold text-base sm:text-lg hover:bg-slate-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.15)] w-full sm:w-auto"
              >
                <PlusCircle className="w-5 h-5 transition-transform group-hover:rotate-90" />
                New Meeting
              </motion.button>

              <form onSubmit={handleJoin} className="relative w-full sm:w-[400px] flex">
                <div className="relative flex-1 group">
                  <div className="absolute inset-y-0 left-4 sm:left-5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-500 transition-colors">
                    <Keyboard className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    value={meetingCode}
                    onChange={(e) => setMeetingCode(e.target.value)}
                    placeholder="Enter a code"
                    className="w-full bg-white/5 backdrop-blur-md border border-white/10 rounded-l-full py-3.5 sm:py-4 pl-12 sm:pl-14 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 focus:bg-white/10 transition-all placeholder:text-slate-500 font-medium truncate text-sm sm:text-base"
                  />
                </div>
                <motion.button
                  whileHover={{ backgroundColor: "#3b82f6" }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={!meetingCode.trim()}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed border border-blue-600 text-white px-5 sm:px-8 rounded-r-full font-bold text-sm sm:text-lg transition-all flex items-center gap-2"
                >
                  Join
                </motion.button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              variants={fadeInUp}
              className="pt-8"
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/sign-in')}
                className="bg-white text-slate-950 px-8 sm:px-10 py-3.5 sm:py-4 rounded-full font-bold text-base sm:text-lg hover:bg-slate-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.15)]"
              >
                Get Started for Free
              </motion.button>
            </motion.div>
          )}
        </motion.div>

        {/* Hero Product Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="w-full max-w-6xl mt-6 sm:mt-8 mb-16 sm:mb-24"
        >
          <motion.div
            animate={{
              y: [0, -10, 0],
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="relative w-full aspect-[16/9] rounded-xl sm:rounded-[2rem] border border-white/10 bg-slate-900/50 backdrop-blur-3xl shadow-[0_0_100px_-20px_rgba(37,99,235,0.3)] overflow-hidden"
          >
            {/* Window Controls */}
            <div className="absolute top-0 inset-x-0 h-10 border-b border-white/10 bg-black/40 flex items-center px-4 gap-2 z-20 backdrop-blur-md">
              <div className="w-3 h-3 rounded-full bg-red-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-green-500/80" />
            </div>
            {/* The Image */}
            <div className="absolute inset-0 pt-10">
              <img
                src="/meeting_app_mockup_v2.png"
                alt="Meeting App Interface"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </div>
          </motion.div>
        </motion.div>

        {/* Features Section */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true, amount: 0.3 }}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-8 w-full max-w-5xl mb-16 sm:mb-24 text-center sm:text-left"
        >
          <motion.div
            variants={fadeInUp}
            whileHover={{ y: -5, backgroundColor: "rgba(255, 255, 255, 0.04)" }}
            className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-white/[0.02] border border-white/5 transition-colors"
          >
            <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-500/10 flex items-center justify-center mb-4 sm:mb-6 mx-auto sm:mx-0">
              <Globe className="w-5 sm:w-6 h-5 sm:h-6 text-blue-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-2 sm:mb-3">Global Connectivity</h3>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">Join from anywhere with ultra-low latency infrastructure for modern remote teams.</p>
          </motion.div>
          <motion.div
            variants={fadeInUp}
            whileHover={{ y: -5, backgroundColor: "rgba(255, 255, 255, 0.04)" }}
            className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-white/[0.02] border border-white/5 transition-colors"
          >
            <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-xl sm:rounded-2xl bg-purple-500/10 flex items-center justify-center mb-4 sm:mb-6 mx-auto sm:mx-0">
              <Shield className="w-5 sm:w-6 h-5 sm:h-6 text-purple-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-2 sm:mb-3">Enterprise Security</h3>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">End-to-end encryption ensures your conversations stay strictly confidential.</p>
          </motion.div>
          <motion.div
            variants={fadeInUp}
            whileHover={{ y: -5, backgroundColor: "rgba(255, 255, 255, 0.04)" }}
            className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-white/[0.02] border border-white/5 transition-colors sm:col-span-2 md:col-span-1"
          >
            <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-4 sm:mb-6 mx-auto sm:mx-0">
              <Zap className="w-5 sm:w-6 h-5 sm:h-6 text-emerald-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-2 sm:mb-3">Seamless Experience</h3>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">One-click join, no downloads required. Built for frictionless collaboration.</p>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-slate-800 text-center text-slate-500 text-sm z-10 relative">
        <p>© 2026 MeetingApp</p>
      </footer>

      {/* Schedule Meeting Modal */}
      <ScheduleMeetingModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
      />

    </div>
  );
}
