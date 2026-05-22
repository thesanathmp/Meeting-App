"use client";

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize,
  LayoutTemplate,
  GalleryThumbnails
} from 'lucide-react';

// Hooks
import { useShareLayout, PresentationMode } from '../hooks/useShareLayout';
import { useStripVirtualization } from '../hooks/useStripVirtualization';

// Components
import ParticipantStrip from './ParticipantStrip';
import FloatingThumbnails from './FloatingThumbnails';
import FullscreenShare from './FullscreenShare';
import ScreenShareView from './ScreenShareView';
import PiPTile from './PiPTile';

// Types (simplified for this implementation)
type UID = string | number;

interface PresentationLayoutProps {
  screenShareTrack: any;
  participants: any[];
  localUser: any;
  activeSpeakerUid: UID | null;
  presenterUid?: UID | null;
  pinnedUid: UID | null;
  isLocalSharing: boolean;
  onPin: (uid: UID | null) => void;
  onStripVisibilityChange: (visibleUids: UID[]) => void;
  meetingName?: string;
  remoteUsers?: any[]; // For RemoteScreenView
}

export default function PresentationLayout({
  screenShareTrack,
  participants,
  localUser,
  activeSpeakerUid,
  presenterUid,
  pinnedUid,
  isLocalSharing,
  onPin,
  onStripVisibilityChange,
  meetingName = "Team Meeting",
  remoteUsers = []
}: PresentationLayoutProps) {
  const { mode, setMode, cycleMode } = useShareLayout();
  const { registerElement, isVisible } = useStripVirtualization(onStripVisibilityChange);

  // Computed participants for the strip/floating views
  // Sort active speaker to top as requested previously
  const processedParticipants = useMemo(() => {
    const list = participants.map(u => ({
      uid: u.uid,
      name: u.name || `User ${u.uid}`,
      avatar: u.avatar,
      hasVideo: u.hasVideo,
      hasAudio: u.hasAudio,
      videoTrack: u.videoTrack
    }));

    if (presenterUid || activeSpeakerUid) {
      list.sort((a, b) => {
        // Presenter always at top
        if (presenterUid && a.uid === presenterUid) return -1;
        if (presenterUid && b.uid === presenterUid) return 1;

        // Active speaker next
        if (activeSpeakerUid && a.uid === activeSpeakerUid) return -1;
        if (activeSpeakerUid && b.uid === activeSpeakerUid) return 1;

        return 0;
      });
    }

    return list;
  }, [participants, activeSpeakerUid, presenterUid]);

  const getModeIcon = () => {
    switch (mode) {
      case 'side-strip': return <LayoutTemplate className="w-5 h-5" />;
      case 'floating': return <GalleryThumbnails className="w-5 h-5" />;
      case 'fullscreen': return <Maximize className="w-5 h-5" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col relative h-full bg-black overflow-hidden group/layout">

      {/* Mode Switcher Toggle - Top Right View Button */}
      <div className="absolute top-2 left-2 sm:top-4 sm:right-4 sm:left-auto z-20">
        <div className="group relative">
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition-all text-sm font-medium shadow-lg">
            {getModeIcon()}
            <span>View</span>
          </button>

          {/* Dropdown Menu */}
          <div className="absolute right-0 mt-2 w-48 py-1.5 rounded-xl bg-[#1A1A1A]/95 backdrop-blur-xl border border-white/10 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 origin-top-right transform scale-95 group-hover:scale-100">
            <button
              onClick={() => setMode('side-strip')}
              className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 hover:bg-white/10 transition-colors ${mode === 'side-strip' ? 'text-blue-400 font-semibold' : 'text-slate-300'}`}
            >
              <LayoutTemplate className="w-4 h-4" /> Side Strip
            </button>
            <button
              onClick={() => setMode('floating')}
              className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 hover:bg-white/10 transition-colors ${mode === 'floating' ? 'text-blue-400 font-semibold' : 'text-slate-300'}`}
            >
              <GalleryThumbnails className="w-4 h-4" /> Floating
            </button>
            <button
              onClick={() => setMode('fullscreen')}
              className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 hover:bg-white/10 transition-colors ${mode === 'fullscreen' ? 'text-blue-400 font-semibold' : 'text-slate-300'}`}
            >
              <Maximize className="w-4 h-4" /> Fullscreen
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 h-full overflow-hidden">

        {/* Main Content Area (Shared Screen) */}
        <div className={`relative flex-1 bg-black flex items-center justify-center overflow-hidden transition-all duration-300 ease-in-out ${mode === 'side-strip' ? 'w-full h-[70%] md:w-[76%] md:h-full' : 'w-full h-full'}`}>

          <ScreenShareView
            track={screenShareTrack}
            isLocal={isLocalSharing}
            presenterId={presenterUid}
            remoteUsers={remoteUsers}
          />

          {/* Floating Mode Overlay */}
          {mode === 'floating' && (
            <FloatingThumbnails
              participants={processedParticipants}
              activeSpeakerUid={activeSpeakerUid}
              pinnedUid={pinnedUid}
              onPin={onPin}
            />
          )}

          {/* Fullscreen Mode UI */}
          {mode === 'fullscreen' && (
            <FullscreenShare
              meetingName={meetingName}
              participantCount={participants.length}
              onExitFullscreen={() => setMode('side-strip')}
            />
          )}
        </div>

        {/* Side Strip Panel */}
        {mode === 'side-strip' && (
          <div className="w-full h-[30%] md:w-[24%] md:h-full shrink-0">
            <ParticipantStrip
              participants={processedParticipants}
              activeSpeakerUid={activeSpeakerUid}
              pinnedUid={pinnedUid}
              onPin={onPin}
              registerElement={registerElement}
              isVisible={isVisible}
            />
          </div>
        )}

      </div>
    </div>
  );
}
