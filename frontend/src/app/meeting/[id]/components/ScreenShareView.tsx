"use client";

import React from 'react';
import { LocalVideoTrack } from 'agora-rtc-react';
import RemoteScreenView from '../../../../components/meeting/RemoteScreenView';

interface ScreenShareViewProps {
  track: any;
  isLocal: boolean;
  presenterId?: string | number | null;
  remoteUsers: any[];
}

export default function ScreenShareView({ track, isLocal, presenterId, remoteUsers }: ScreenShareViewProps) {
  return (
    <div className="w-full h-full presentation-area bg-black flex items-center justify-center overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: `
        .presentation-area video {
          object-fit: contain !important;
        }
      `}} />
      
      {isLocal ? (
        <LocalVideoTrack
          track={track}
          play={true}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      ) : presenterId ? (
        <RemoteScreenView userId={presenterId} remoteUsers={remoteUsers} />
      ) : null}
    </div>
  );
}
