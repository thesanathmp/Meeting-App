'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Home, ArrowLeft, Search, HelpCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0A0C10] flex items-center justify-center p-6 font-sans overflow-hidden relative">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse delay-700" />

      <div className="max-w-2xl w-full text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Glitchy 404 Text */}
          <div className="relative inline-block mb-8">
            <h1 className="text-[12rem] font-black text-white leading-none tracking-tighter opacity-5">
              404
            </h1>
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.span
                animate={{
                  scale: [1, 1.05, 1],
                  rotate: [0, 1, -1, 0]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-br from-indigo-400 via-white to-blue-400 tracking-tight"
              >
                Lost in Space
              </motion.span>
            </div>
          </div>

          <p className="text-slate-400 text-xl font-medium mb-12 max-w-md mx-auto leading-relaxed">
            404 Not Found
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/workspace/dashboard">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-sm flex items-center gap-3 transition-all shadow-lg shadow-indigo-500/20 w-full sm:w-auto"
              >
                <Home className="w-5 h-5" />
                Return to Dashboard
              </motion.button>
            </Link>

            <button
              onClick={() => window.history.back()}
              className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-2xl font-bold text-sm flex items-center gap-3 transition-all w-full sm:w-auto justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
              Go Back
            </button>
          </div>
        </motion.div>
      </div>

      {/* Decorative Orbs */}
      <div className="absolute top-[20%] right-[15%] w-2 h-2 bg-indigo-500 rounded-full blur-[1px] animate-pulse" />
      <div className="absolute bottom-[30%] left-[20%] w-1.5 h-1.5 bg-blue-500 rounded-full blur-[1px] animate-pulse delay-1000" />
      <div className="absolute top-[60%] left-[10%] w-1 h-1 bg-white/40 rounded-full blur-[1px] animate-pulse delay-500" />
    </div>
  );
}
