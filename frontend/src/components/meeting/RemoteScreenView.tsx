"use client";

import React from 'react';
import { RemoteVideoTrack, useRemoteUserTrack } from 'agora-rtc-react';
import { Loader2 } from 'lucide-react';

interface RemoteScreenViewProps {
  userId: number | string;
  remoteUsers: any[];
}

export default function RemoteScreenView({ userId, remoteUsers }: RemoteScreenViewProps) {
  const presenter = remoteUsers.find(u => Number(u.uid) === Number(userId));
  const { track } = useRemoteUserTrack(presenter, 'video');

  if (!track) {
    return (
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-slate-500 text-sm font-medium">Connecting to screen share...</p>
      </div>
    );
  }

  return (
    <RemoteVideoTrack
      track={track}
      play={true}
      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
    />
  );
}
