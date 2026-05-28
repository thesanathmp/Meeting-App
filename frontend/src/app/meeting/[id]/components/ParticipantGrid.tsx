'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  LocalUser,
  RemoteUser,
  LocalVideoTrack,
  type IAgoraRTCRemoteUser,
  type ILocalAudioTrack,
  type ILocalVideoTrack,
} from 'agora-rtc-react';
import { Mic, MicOff, LayoutGrid, Presentation, ChevronLeft, ChevronRight, Pin, PinOff } from 'lucide-react';
import './ParticipantGrid.css';

/* ─────────────────────── Types ─────────────────────── */

interface Participant {
  user_id: number | string;
  name: string;
  avatar_url?: string;
  role?: string;
}

interface ParticipantGridProps {
  user: { id: number | string; name: string; avatar_url?: string } | null;
  participantsInfo: Participant[];
  remoteUsers: IAgoraRTCRemoteUser[];
  localMicrophoneTrack: ILocalAudioTrack | null;
  localCameraTrack: ILocalVideoTrack | null;
  isMicOn: boolean;
  isVideoOn: boolean;
  activeSpeakerUid?: number | string | null;
  /** Host user ID — auto-pinned as spotlight on mount */
  hostUserId?: number | string | null;
  onPageChange?: (visibleUids: (number | string)[]) => void;
}

/* ─────────────────────── VideoTile ─────────────────────── */

interface VideoTileProps {
  participant: Participant;
  remoteUser?: IAgoraRTCRemoteUser;
  isSpeaking: boolean;
  isPinned: boolean;
  onPin: () => void;
  compact?: boolean;
  tileWidth: number;
  tileHeight: number;
}

const VideoTile = React.memo(function VideoTile({
  participant,
  remoteUser,
  isSpeaking,
  isPinned,
  onPin,
  compact = false,
  tileWidth,
  tileHeight,
}: VideoTileProps) {
  const hasVideo = remoteUser?.hasVideo || false;
  const hasAudio = remoteUser?.hasAudio || false;

  return (
    <div
      className="pgrid-tile-wrapper"
      style={{ width: tileWidth, height: tileHeight }}
    >
      <div
        className={`participant-tile ${isSpeaking ? 'is-speaking' : ''}`}
      >
        {remoteUser && hasVideo ? (
          <RemoteUser user={remoteUser} className="tile-video" playAudio={true} playVideo={true} />
        ) : (
          <>
            {remoteUser && (
              <div className="absolute w-0 h-0 opacity-0 pointer-events-none overflow-hidden">
                <RemoteUser user={remoteUser} playAudio={true} playVideo={false} />
              </div>
            )}
            <div className="tile-avatar">
              {participant.avatar_url ? (
                <img src={participant.avatar_url} alt="" className="tile-avatar-img" />
              ) : (
                <span className="tile-avatar-initial">
                  {participant.name?.charAt(0)?.toUpperCase() || '?'}
                </span>
              )}
            </div>
          </>
        )}

        <div className="tile-bottom-bar">
          <div className={`tile-mic-badge ${hasAudio ? 'tile-mic-on' : 'tile-mic-off'}`}>
            {hasAudio ? <Mic className="tile-mic-icon" /> : <MicOff className="tile-mic-icon" />}
          </div>
          <span className="tile-name">{participant.name}</span>
        </div>

        {!compact && (
          <button className="tile-pin-btn" onClick={onPin} title={isPinned ? 'Unpin' : 'Pin'}>
            {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
          </button>
        )}
      </div>
    </div>
  );
});

/* ─────────────────────── SelfTile ─────────────────────── */

interface SelfTileProps {
  user: ParticipantGridProps['user'];
  localMicrophoneTrack: ILocalAudioTrack | null;
  localCameraTrack: ILocalVideoTrack | null;
  isMicOn: boolean;
  isVideoOn: boolean;
  isSpeaking: boolean;
  isPinned: boolean;
  onPin: () => void;
  compact?: boolean;
  tileWidth: number;
  tileHeight: number;
}

const SelfTile = React.memo(function SelfTile({
  user,
  localMicrophoneTrack,
  localCameraTrack,
  isMicOn,
  isVideoOn,
  isSpeaking,
  isPinned,
  onPin,
  compact = false,
  tileWidth,
  tileHeight,
}: SelfTileProps) {
  return (
    <div
      className="pgrid-tile-wrapper"
      style={{ width: tileWidth, height: tileHeight }}
    >
      <div
        className={`participant-tile ${isSpeaking ? 'is-speaking' : ''}`}
      >
        {isVideoOn && localCameraTrack ? (
          <LocalVideoTrack
            track={localCameraTrack}
            play={true}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            className={`tile-video ${!isVideoOn ? 'hidden' : ''}`}
          />
        ) : null}

        {!isVideoOn && (
          <div className="tile-avatar">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="" className="tile-avatar-img" />
            ) : (
              <span className="tile-avatar-initial">
                {user?.name?.charAt(0)?.toUpperCase() || 'Y'}
              </span>
            )}
          </div>
        )}

        <div className="tile-bottom-bar">
          <div className={`tile-mic-badge ${isMicOn ? 'tile-mic-on' : 'tile-mic-off'}`}>
            {isMicOn ? <Mic className="tile-mic-icon" /> : <MicOff className="tile-mic-icon" />}
          </div>
          <span className="tile-name">{user?.name || 'You'} (You)</span>
        </div>

        {!compact && (
          <button className="tile-pin-btn" onClick={onPin} title={isPinned ? 'Unpin' : 'Pin'}>
            {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
          </button>
        )}
      </div>
    </div>
  );
});

/* ─────────────────────── Grid Layout Engine ─────────────────────── */

function getGridLayout(count: number, isMobile: boolean): { cols: number; rows: number } {
  if (isMobile) {
    if (count <= 1) return { cols: 1, rows: 1 };
    if (count <= 2) return { cols: 1, rows: 2 };
    if (count <= 4) return { cols: 2, rows: 2 };
    if (count <= 6) return { cols: 2, rows: 3 };
    return { cols: 2, rows: Math.ceil(count / 2) };
  }
  if (count <= 1) return { cols: 1, rows: 1 };
  if (count <= 2) return { cols: 2, rows: 1 };
  if (count <= 4) return { cols: 2, rows: 2 };
  if (count <= 6) return { cols: 3, rows: 2 };
  if (count <= 9) return { cols: 3, rows: 3 };
  if (count <= 16) return { cols: 4, rows: 4 };
  if (count <= 25) return { cols: 5, rows: 5 };
  return { cols: 5, rows: 5 };
}

const TILES_PER_PAGE = 25;
const GAP = 8;
const PADDING = 12;
const ASPECT_RATIO = 16 / 9;

/** Calculate tile dimensions that fit exactly within the container */
function calcTileSize(
  containerW: number,
  containerH: number,
  cols: number,
  rows: number
): { w: number; h: number } {
  const availW = containerW - PADDING * 2 - GAP * (cols - 1);
  const availH = containerH - PADDING * 2 - GAP * (rows - 1);

  const tileW_byWidth = availW / cols;
  const tileH_byWidth = tileW_byWidth / ASPECT_RATIO;

  const tileH_byHeight = availH / rows;
  const tileW_byHeight = tileH_byHeight * ASPECT_RATIO;

  // Pick whichever fits: constrained by width or height
  if (tileH_byWidth * rows + GAP * (rows - 1) <= availH + 1) {
    return { w: Math.floor(tileW_byWidth), h: Math.floor(tileH_byWidth) };
  }
  return { w: Math.floor(tileW_byHeight), h: Math.floor(tileH_byHeight) };
}

/* ─────────────────────── Main Component ─────────────────────── */

export default function ParticipantGrid({
  user,
  participantsInfo,
  remoteUsers,
  localMicrophoneTrack,
  localCameraTrack,
  isMicOn,
  isVideoOn,
  activeSpeakerUid,
  hostUserId,
  onPageChange,
}: ParticipantGridProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [pinnedUid, setPinnedUid] = useState<number | string | null>(hostUserId ?? null);
  const [viewMode, setViewMode] = useState<'gallery' | 'speaker'>(hostUserId ? 'speaker' : 'gallery');
  const [pageOpacity, setPageOpacity] = useState(1);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const hasAutoPlinnedRef = useRef(false);

  // Auto-pin host on first load (only once)
  useEffect(() => {
    if (hostUserId && !hasAutoPlinnedRef.current && participantsInfo.length > 0) {
      setPinnedUid(hostUserId);
      setViewMode('speaker');
      hasAutoPlinnedRef.current = true;
    }
  }, [hostUserId, participantsInfo]);

  // Measure container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      setContainerSize({ w: el.clientWidth, h: el.clientHeight });
    };
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build ordered participant list: self first, then only Agora-connected remote users
  const allTiles = useMemo(() => {
    const self = { user_id: user?.id ?? 0, name: user?.name ?? 'You', avatar_url: user?.avatar_url, role: 'self' };
    const others = remoteUsers.map(ru => {
      const info = participantsInfo.find(p => Number(p.user_id) === Number(ru.uid));
      return {
        user_id: ru.uid,
        name: info?.name || `User ${ru.uid}`,
        avatar_url: info?.avatar_url,
        role: info?.role || 'participant',
      };
    });
    return [self, ...others] as Participant[];
  }, [remoteUsers, participantsInfo, user]);

  const totalPages = Math.max(1, Math.ceil(allTiles.length / TILES_PER_PAGE));

  useEffect(() => {
    if (currentPage >= totalPages) setCurrentPage(Math.max(0, totalPages - 1));
  }, [totalPages, currentPage]);

  const visibleTiles = useMemo(() => {
    const start = currentPage * TILES_PER_PAGE;
    return allTiles.slice(start, start + TILES_PER_PAGE);
  }, [allTiles, currentPage]);

  useEffect(() => {
    if (onPageChange) {
      onPageChange(visibleTiles.map(t => t.user_id));
    }
  }, [visibleTiles, onPageChange]);

  const goToPage = useCallback((page: number) => {
    if (page < 0 || page >= totalPages || page === currentPage) return;
    setPageOpacity(0);
    setTimeout(() => {
      setCurrentPage(page);
      setPageOpacity(1);
    }, 80);
  }, [totalPages, currentPage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goToPage(currentPage + 1);
      if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPage, currentPage]);

  const handlePin = useCallback((uid: number | string) => {
    setPinnedUid(prev => {
      if (prev === uid) {
        setViewMode('gallery');
        return null;
      }
      setViewMode('speaker');
      return uid;
    });
  }, []);

  const pinnedParticipant = useMemo(() => {
    if (viewMode !== 'speaker') return null;
    const target = pinnedUid ?? activeSpeakerUid;
    if (!target) return null;
    return allTiles.find(t => Number(t.user_id) === Number(target)) ?? null;
  }, [viewMode, pinnedUid, activeSpeakerUid, allTiles]);

  // Calculate layout
  const isMobile = containerSize.w > 0 && containerSize.w < 640;
  const { cols, rows } = getGridLayout(visibleTiles.length, isMobile);
  const { w: tileW, h: tileH } = useMemo(
    () => containerSize.w > 0
      ? calcTileSize(containerSize.w, containerSize.h, cols, rows)
      : { w: 200, h: 112 },
    [containerSize, cols, rows]
  );

  /* ═══════════════════ VIEW DROPDOWN ═══════════════════ */
  const renderViewToggle = () => (
    <div className="absolute top-2 left-2 sm:top-4 sm:right-4 sm:left-auto z-20">
      <div className="group relative">
        <button className="flex items-center gap-1.5 sm:gap-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition-all text-xs sm:text-sm font-medium shadow-lg">
          {viewMode === 'gallery' ? <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Presentation className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          <span>View</span>
        </button>
        
        <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-44 sm:w-48 py-1.5 rounded-xl bg-[#1A1A1A]/95 backdrop-blur-xl border border-white/10 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 origin-top-left sm:origin-top-right transform scale-95 group-hover:scale-100">
          <button 
            onClick={() => setViewMode('gallery')}
            className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 hover:bg-white/10 transition-colors ${viewMode === 'gallery' ? 'text-blue-400 font-semibold' : 'text-slate-300'}`}
          >
            <LayoutGrid className="w-4 h-4" /> Gallery View
          </button>
          <button 
            onClick={() => {
              if (pinnedUid || activeSpeakerUid) {
                setViewMode('speaker');
              }
            }}
            disabled={!pinnedUid && !activeSpeakerUid}
            className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 transition-colors ${viewMode === 'speaker' ? 'text-blue-400 font-semibold' : 'text-slate-300'} ${(!pinnedUid && !activeSpeakerUid) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/10'}`}
            title={(!pinnedUid && !activeSpeakerUid) ? 'Someone must speak or be pinned to use Speaker View' : ''}
          >
            <Presentation className="w-4 h-4" /> Speaker View
          </button>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ SPEAKER VIEW ═══════════════════ */
  if (viewMode === 'speaker' && pinnedParticipant) {
    const pinnedRemote = remoteUsers.find(u => Number(u.uid) === Number(pinnedParticipant.user_id));
    const isSelf = Number(pinnedParticipant.user_id) === Number(user?.id);
    const stripTiles = allTiles.filter(t => Number(t.user_id) !== Number(pinnedParticipant.user_id));

    return (
      <div className="pgrid-root" ref={containerRef}>
        {renderViewToggle()}

        <div className="pgrid-speaker-layout">
          <div className="pgrid-spotlight">
            {isSelf ? (
              <SelfTile
                user={user}
                localMicrophoneTrack={localMicrophoneTrack}
                localCameraTrack={localCameraTrack}
                isMicOn={isMicOn}
                isVideoOn={isVideoOn}
                isSpeaking={Number(activeSpeakerUid) === Number(user?.id)}
                isPinned={true}
                onPin={() => handlePin(pinnedParticipant.user_id)}
                tileWidth={containerSize.w ? (containerSize.w < 640 ? containerSize.w - 12 : containerSize.w - 200 - 32) : 600}
                tileHeight={containerSize.h ? (containerSize.w < 640 ? containerSize.h - 98 - 12 : containerSize.h - 24) : 400}
              />
            ) : (
              <VideoTile
                participant={pinnedParticipant}
                remoteUser={pinnedRemote}
                isSpeaking={Number(activeSpeakerUid) === Number(pinnedParticipant.user_id)}
                isPinned={true}
                onPin={() => handlePin(pinnedParticipant.user_id)}
                tileWidth={containerSize.w ? (containerSize.w < 640 ? containerSize.w - 12 : containerSize.w - 200 - 32) : 600}
                tileHeight={containerSize.h ? (containerSize.w < 640 ? containerSize.h - 98 - 12 : containerSize.h - 24) : 400}
              />
            )}
          </div>

          <div className="pgrid-strip">
            {stripTiles.map(tile => {
              const isTileSelf = Number(tile.user_id) === Number(user?.id);
              const remote = remoteUsers.find(u => Number(u.uid) === Number(tile.user_id));
              return isTileSelf ? (
                <SelfTile
                  key="self-strip"
                  user={user}
                  localMicrophoneTrack={localMicrophoneTrack}
                  localCameraTrack={localCameraTrack}
                  isMicOn={isMicOn}
                  isVideoOn={isVideoOn}
                  isSpeaking={Number(activeSpeakerUid) === Number(user?.id)}
                  isPinned={false}
                  onPin={() => handlePin(tile.user_id)}
                  compact
                  tileWidth={200}
                  tileHeight={112}
                />
              ) : (
                <VideoTile
                  key={tile.user_id}
                  participant={tile}
                  remoteUser={remote}
                  isSpeaking={Number(activeSpeakerUid) === Number(tile.user_id)}
                  isPinned={false}
                  onPin={() => handlePin(tile.user_id)}
                  compact
                  tileWidth={200}
                  tileHeight={112}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════ GALLERY VIEW ═══════════════════ */
  return (
    <div className="pgrid-root" ref={containerRef}>
      {renderViewToggle()}

      <div
        className="pgrid-gallery"
        style={{
          opacity: pageOpacity,
          transition: 'opacity 150ms ease-in-out',
        }}
      >
        {visibleTiles.map((tile) => {
          const isSelf = Number(tile.user_id) === Number(user?.id);
          const remote = remoteUsers.find(u => Number(u.uid) === Number(tile.user_id));
          const speaking = Number(activeSpeakerUid) === Number(tile.user_id);

          return isSelf ? (
            <SelfTile
              key="self"
              user={user}
              localMicrophoneTrack={localMicrophoneTrack}
              localCameraTrack={localCameraTrack}
              isMicOn={isMicOn}
              isVideoOn={isVideoOn}
              isSpeaking={speaking}
              isPinned={pinnedUid === tile.user_id}
              onPin={() => handlePin(tile.user_id)}
              tileWidth={tileW}
              tileHeight={tileH}
            />
          ) : (
            <VideoTile
              key={tile.user_id}
              participant={tile}
              remoteUser={remote}
              isSpeaking={speaking}
              isPinned={pinnedUid === tile.user_id}
              onPin={() => handlePin(tile.user_id)}
              tileWidth={tileW}
              tileHeight={tileH}
            />
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="pgrid-pagination">
          <button
            className="pgrid-page-btn"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="pgrid-page-label">
            {currentPage + 1} / {totalPages}
          </span>
          <button
            className="pgrid-page-btn"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages - 1}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
