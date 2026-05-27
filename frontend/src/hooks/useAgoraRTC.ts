import { useState, useEffect, useRef, useCallback } from 'react';
import AgoraRTC, {
  useLocalCameraTrack,
  useLocalMicrophoneTrack,
  useRTCClient,
  useRemoteUsers,
} from 'agora-rtc-react';
import { toast } from 'sonner';

interface UseAgoraRTCProps {
  appId: string;
  channel: string;
  token: string | null;
  uid: number | null;
  activeConnection: boolean;
  isMicOn: boolean;
  isVideoOn: boolean;
}

export function useAgoraRTC({
  appId,
  channel,
  token,
  uid,
  activeConnection,
  isMicOn,
  isVideoOn
}: UseAgoraRTCProps) {
  const agoraClient = useRTCClient();
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isScreenTrackReady, setIsScreenTrackReady] = useState(false);
  const screenTrackRef = useRef<any>(null);
  const joinedChannelRef = useRef<string | null>(null);
  const processingRef = useRef(false);
  // Track join state so React effects can react to it
  const [isJoined, setIsJoined] = useState(false);
  // Track which tracks are currently published to avoid double-publish
  const publishedTracksRef = useRef<Set<string>>(new Set());

  // Store the latest desired state in a ref so async operations always see current values
  const desiredRef = useRef({ channel, token, uid, activeConnection, appId });
  desiredRef.current = { channel, token, uid, activeConnection, appId };

  // The core connect/reconnect function — operates outside React's strict effect lifecycle
  const reconcile = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      const { channel: ch, token: tk, uid: u, activeConnection: active, appId: app } = desiredRef.current;

      // If missing required params, just leave if connected
      if (!active || !tk || !u || !ch) {
        if (joinedChannelRef.current) {
          try { await agoraClient.leave(); } catch (e) {}
          joinedChannelRef.current = null;
          publishedTracksRef.current.clear();
          setIsJoined(false);
        }
        return;
      }

      // Already on this channel — nothing to do
      if (joinedChannelRef.current === ch) return;

      // Leave current channel if connected
      const state = agoraClient.connectionState;
      if (state !== 'DISCONNECTED') {
        console.log('[Agora] Leaving current channel. State:', state);
        try { 
          await agoraClient.leave(); 
        } catch (e) {
          console.warn('[Agora] Leave error (safe to ignore):', e);
        }
        joinedChannelRef.current = null;
        publishedTracksRef.current.clear();
        setIsJoined(false);

        // Increased delay to ensure Agora SDK fully clean up internal WebSockets
        await new Promise(r => setTimeout(r, 500));
      }

      // Re-check desired state — it may have changed while we were leaving
      const latest = desiredRef.current;
      if (!latest.activeConnection || !latest.token || !latest.uid || !latest.channel) {
        console.log('[Agora] Join aborted: missing parameters after leave');
        return;
      }

      // Join the desired channel
      console.log('[Agora] Joining channel:', latest.channel);
      try {
        await agoraClient.join(latest.appId, latest.channel, latest.token, latest.uid);
        joinedChannelRef.current = latest.channel;
        setIsJoined(true);
        console.log('[Agora] Successfully joined channel:', latest.channel);
      } catch (joinErr: any) {
        // If we get a WS_ABORT or similar, it might be a temporary SDK state issue
        console.error('[Agora] Join operation failed:', joinErr);
        throw joinErr; // Caught by outer catch for retry
      }

    } catch (err: any) {
      console.error('[Agora] Join failed:', err?.message || err);
      // If the desired state changed while we were trying, retry
      const latest = desiredRef.current;
      if (latest.channel !== joinedChannelRef.current && latest.token && latest.activeConnection) {
        // Schedule a retry
        setTimeout(() => {
          processingRef.current = false;
          reconcile();
        }, 500);
        return;
      }
    } finally {
      processingRef.current = false;
    }

    // Check if state changed while we were processing — if so, reconcile again
    const latest = desiredRef.current;
    if (latest.channel !== joinedChannelRef.current && latest.token && latest.activeConnection) {
      reconcile();
    }
  }, [agoraClient]);

  // Trigger reconciliation when any input changes
  useEffect(() => {
    reconcile();
  }, [activeConnection, token, channel, uid, appId, reconcile]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const state = agoraClient.connectionState;
      if (state === 'CONNECTED' || state === 'CONNECTING' || state === 'RECONNECTING') {
        agoraClient.leave().catch(() => {});
      }
      joinedChannelRef.current = null;
      publishedTracksRef.current.clear();
    };
  }, [agoraClient]);

  // 2. Setup Local Tracks (Manual Control for absolute hardware precision)
  const [localMicrophoneTrack, setLocalMicrophoneTrack] = useState<any>(null);
  const [localCameraTrack, setLocalCameraTrack] = useState<any>(null);

  // Microphone Lifecycle
  useEffect(() => {
    let track: any = null;
    let cancelled = false;

    if (isMicOn) {
      AgoraRTC.createMicrophoneAudioTrack().then(t => {
        if (cancelled) {
          t.stop();
          t.close();
          return;
        }
        track = t;
        setLocalMicrophoneTrack(t);
      }).catch(err => {
        console.warn('[Agora] Mic track creation failed:', err);
        toast.error('Microphone Access Failed: Please enable microphone permissions in your browser website settings.');
      });
    }

    return () => {
      cancelled = true;
      if (track) {
        if (publishedTracksRef.current.has('mic')) {
          agoraClient.unpublish(track).catch(() => {});
          publishedTracksRef.current.delete('mic');
        }
        track.stop();
        track.close();
        setLocalMicrophoneTrack(null);
      }
    };
  }, [isMicOn, agoraClient]);

  // Camera Lifecycle
  useEffect(() => {
    let track: any = null;
    let cancelled = false;

    if (isVideoOn && !isScreenSharing) {
      AgoraRTC.createCameraVideoTrack({ encoderConfig: '720p_1' }).then(t => {
        if (cancelled) {
          t.stop();
          t.close();
          return;
        }
        track = t;
        setLocalCameraTrack(t);
      }).catch(err => {
        console.warn('[Agora] Camera track creation failed:', err);
        toast.error('Camera Access Failed: Please enable camera permissions in your browser website settings.');
      });
    }

    return () => {
      cancelled = true;
      if (track) {
        if (publishedTracksRef.current.has('cam')) {
          agoraClient.unpublish(track).catch(() => {});
          publishedTracksRef.current.delete('cam');
        }
        track.stop();
        track.close();
        setLocalCameraTrack(null);
      }
    };
  }, [isVideoOn, isScreenSharing, agoraClient]);

  // 3. Publish Tracks Safely
  useEffect(() => {
    if (!isJoined || !localMicrophoneTrack || !isMicOn) return;
    
    if (!publishedTracksRef.current.has('mic')) {
      agoraClient.publish(localMicrophoneTrack).then(() => {
        publishedTracksRef.current.add('mic');
      }).catch(err => console.warn('[Agora] Failed to publish mic track:', err));
    }
  }, [isJoined, localMicrophoneTrack, isMicOn, agoraClient]);

  useEffect(() => {
    if (!isJoined || !localCameraTrack || !isVideoOn || isScreenSharing) return;

    if (!publishedTracksRef.current.has('cam')) {
      agoraClient.publish(localCameraTrack).then(() => {
        publishedTracksRef.current.add('cam');
      }).catch(err => console.warn('[Agora] Failed to publish camera track:', err));
    }
  }, [isJoined, localCameraTrack, isVideoOn, isScreenSharing, agoraClient]);

  // 5. Remote Users
  const remoteUsers = useRemoteUsers(agoraClient);

  // 6. Screen Share Logic
  useEffect(() => {
    if (!isScreenSharing) {
      if (screenTrackRef.current) {
        agoraClient.unpublish(screenTrackRef.current).catch(() => {});
        screenTrackRef.current.stop();
        screenTrackRef.current.close();
        screenTrackRef.current = null;
      }
      setIsScreenTrackReady(false);
      return;
    }

    let cancelled = false;
    const startScreenShare = async () => {
      try {
        if (localCameraTrack && publishedTracksRef.current.has('cam')) {
          await agoraClient.unpublish(localCameraTrack).catch(() => {});
          publishedTracksRef.current.delete('cam');
        }

        const track = await AgoraRTC.createScreenVideoTrack(
          { encoderConfig: '1080p_1' },
          'disable'
        );

        if (cancelled) {
          if (Array.isArray(track)) { track[0].stop(); track[0].close(); }
          else { track.stop(); track.close(); }
          return;
        }

        const videoTrack = Array.isArray(track) ? track[0] : track;
        screenTrackRef.current = videoTrack;

        await agoraClient.publish(videoTrack);
        setIsScreenTrackReady(true);

        videoTrack.on('track-ended', () => {
          setIsScreenSharing(false);
          toast.info('Screen share stopped');
        });
      } catch (err: any) {
        if (!cancelled) {
          setIsScreenSharing(false);
          if (err?.code !== 'PERMISSION_DENIED') {
            toast.error('Screen sharing failed');
          }
        }
      }
    };

    startScreenShare();
    return () => { cancelled = true; };
  }, [isScreenSharing, agoraClient, localCameraTrack]);


  return {
    remoteUsers,
    localMicrophoneTrack,
    localCameraTrack,
    screenTrack: screenTrackRef.current,
    isScreenSharing,
    setIsScreenSharing,
    isScreenTrackReady,
    agoraClient
  };
}
