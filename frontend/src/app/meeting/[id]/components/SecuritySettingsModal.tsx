"use client";

import { ShieldCheck, MessageSquare, MonitorUp, Circle, Unlock, Lock, Edit3, LayoutGrid, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SecuritySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  meetingFeatures: any[];
  isFeaturesLoading: boolean;
  onToggleFeature: (key: string, isEnabled: boolean) => void;
  annotationSettings: { enabled: boolean; internalOnly: boolean };
  onUpdateAnnotationSettings: (updates: any) => void;
  isHost: boolean;
}

export default function SecuritySettingsModal({
  isOpen,
  onClose,
  meetingFeatures,
  isFeaturesLoading,
  onToggleFeature,
  annotationSettings,
  onUpdateAnnotationSettings,
  isHost
}: SecuritySettingsModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-slate-900 border border-white/10 rounded-3xl w-full max-w-md shadow-[0_32px_64px_-12px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[85vh]"
          >
            {/* Sticky Header */}
            <div className="p-6 sm:p-8 border-b border-white/5 bg-slate-900/50 backdrop-blur-xl relative shrink-0">
              <button 
                onClick={onClose} 
                className="absolute top-6 right-6 p-2 rounded-xl text-slate-500 hover:text-white hover:bg-white/5 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-6">
                <ShieldCheck className="w-7 h-7 text-indigo-400" />
              </div>
              
              <h2 className="text-2xl font-bold text-white mb-2">Meeting Security</h2>
              <p className="text-sm text-slate-400">Manage what participants can do in this session.</p>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-8 pt-4">
              <div className="space-y-3">
                {meetingFeatures.filter(f => f.feature_key !== 'annotation').map((feature: any) => (
                  <div key={feature.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.05] transition-all group">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl transition-colors ${feature.is_enabled ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-500/10 text-slate-500'}`}>
                         {feature.feature_key === 'messaging' && <MessageSquare className="w-4.5 h-4.5" />}
                         {feature.feature_key === 'screen_share' && <MonitorUp className="w-4.5 h-4.5" />}
                         {feature.feature_key === 'recording' && <Circle className="w-4.5 h-4.5" />}
                         {feature.feature_key === 'breakout_rooms' && <LayoutGrid className="w-4.5 h-4.5" />}
                         {feature.feature_key === 'guest_access' && (feature.is_enabled ? <Unlock className="w-4.5 h-4.5" /> : <Lock className="w-4.5 h-4.5" />)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white capitalize leading-tight mb-1">{feature.feature_key.replace('_', ' ')}</p>
                        <p className={`text-[10px] font-black uppercase tracking-wider ${feature.is_enabled ? 'text-indigo-400' : 'text-slate-500'}`}>
                          {feature.is_enabled ? 'Enabled' : 'Restricted'}
                        </p>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => onToggleFeature(feature.feature_key, !feature.is_enabled)}
                      disabled={isFeaturesLoading}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all focus:outline-none ${feature.is_enabled ? 'bg-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-slate-700'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${feature.is_enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                ))}
                
                {isHost && (
                  <div className="pt-4 mt-2 border-t border-white/5 space-y-3">
                    <div className="flex items-center justify-between p-4 rounded-2xl bg-indigo-600/5 border border-indigo-500/10 transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl transition-colors ${annotationSettings.enabled ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-500/10 text-slate-500'}`}>
                          <Edit3 className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white leading-tight mb-1">Annotation Tools</p>
                          <p className={`text-[10px] font-black uppercase tracking-wider ${annotationSettings.enabled ? 'text-indigo-400' : 'text-slate-500'}`}>
                            {annotationSettings.enabled ? 'Active' : 'Disabled'}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => onUpdateAnnotationSettings({ enabled: !annotationSettings.enabled })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all focus:outline-none ${annotationSettings.enabled ? 'bg-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-slate-700'}`}
                      >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${annotationSettings.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>

                    {annotationSettings.enabled && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="flex items-center justify-between p-4 rounded-2xl bg-amber-600/5 border border-amber-500/10 transition-all overflow-hidden"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl transition-colors ${annotationSettings.internalOnly ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-500/10 text-slate-500'}`}>
                            <ShieldCheck className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white leading-tight mb-1">Restrict to Internal</p>
                            <p className={`text-[10px] font-black uppercase tracking-wider ${annotationSettings.internalOnly ? 'text-amber-400' : 'text-slate-500'}`}>
                              {annotationSettings.internalOnly ? 'Team only' : 'Public'}
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => onUpdateAnnotationSettings({ internalOnly: !annotationSettings.internalOnly })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all focus:outline-none ${annotationSettings.internalOnly ? 'bg-amber-600 shadow-[0_0_15px_rgba(217,119,6,0.4)]' : 'bg-slate-700'}`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${annotationSettings.internalOnly ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="p-6 sm:p-8 pt-4 border-t border-white/5 bg-slate-900/50 backdrop-blur-xl shrink-0">
              <button 
                onClick={onClose}
                className="w-full py-4 rounded-2xl bg-white/5 text-white font-bold hover:bg-white/10 transition-all border border-white/10 flex items-center justify-center gap-2"
              >
                Close Settings
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
