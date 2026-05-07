import { useState, useEffect, useRef } from 'react';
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
  const isJoiningRef = useRef(false);
  // Track join state so React effects can react to it
  const [isJoined, setIsJoined] = useState(false);
  // Track which tracks are currently published to avoid double-publish
  const publishedTracksRef = useRef<Set<string>>(new Set());

  // 1. Manual Join/Leave — handles dynamic channel switching for breakout rooms
  useEffect(() => {
    if (!activeConnection || !token || !uid || !channel) return;

    // If already on this channel, skip
    if (joinedChannelRef.current === channel) return;

    let cancelled = false;

    const switchChannel = async () => {
      if (isJoiningRef.current) return;
      isJoiningRef.current = true;

      try {
        // Leave current channel if connected
        if (joinedChannelRef.current) {
          try {
            await agoraClient.leave();
          } catch (e) {
            // Ignore leave errors (might not be connected)
          }
          joinedChannelRef.current = null;
          publishedTracksRef.current.clear();
          setIsJoined(false);
        }

        if (cancelled) return;

        // Join the new channel
        await agoraClient.join(appId, channel, token, uid);
        if (!cancelled) {
          joinedChannelRef.current = channel;
          setIsJoined(true);
          console.log('[Agora] Joined channel:', channel);
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error('Agora channel switch failed:', err);
        }
      } finally {
        isJoiningRef.current = false;
      }
    };

    switchChannel();

    return () => { cancelled = true; };
  }, [activeConnection, token, channel, uid, appId, agoraClient]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (joinedChannelRef.current) {
        agoraClient.leave().catch(() => {});
        joinedChannelRef.current = null;
        publishedTracksRef.current.clear();
        setIsJoined(false);
      }
    };
  }, [agoraClient]);

  // 2. Setup Local Tracks
  const { localMicrophoneTrack } = useLocalMicrophoneTrack(isMicOn);
  const { localCameraTrack } = useLocalCameraTrack(isVideoOn);

  // 3. Publish/Unpublish microphone track independently
  useEffect(() => {
    if (!isJoined) return;

    const handleMicTrack = async () => {
      if (localMicrophoneTrack) {
        if (!publishedTracksRef.current.has('mic')) {
          try {
            await agoraClient.publish(localMicrophoneTrack);
            publishedTracksRef.current.add('mic');
            console.log('[Agora] Microphone track published');
          } catch (err) {
            console.warn('[Agora] Failed to publish mic track:', err);
          }
        }
      } else {
        // Mic was turned off — track is destroyed by the SDK hook
        publishedTracksRef.current.delete('mic');
      }
    };

    handleMicTrack();
  }, [localMicrophoneTrack, isJoined, agoraClient]);

  // 4. Publish/Unpublish camera track independently
  useEffect(() => {
    if (!isJoined || isScreenSharing) return;

    const handleCamTrack = async () => {
      if (localCameraTrack) {
        if (!publishedTracksRef.current.has('cam')) {
          try {
            await agoraClient.publish(localCameraTrack);
            publishedTracksRef.current.add('cam');
            console.log('[Agora] Camera track published');
          } catch (err) {
            console.warn('[Agora] Failed to publish camera track:', err);
          }
        }
      } else {
        publishedTracksRef.current.delete('cam');
      }
    };

    handleCamTrack();
  }, [localCameraTrack, isJoined, agoraClient, isScreenSharing]);

  // 5. Remote Users
  const remoteUsers = useRemoteUsers();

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
        if (localCameraTrack) {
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

  // Re-publish camera when screen share stops
  useEffect(() => {
    if (!isScreenSharing && localCameraTrack && isJoined && joinedChannelRef.current) {
      if (!publishedTracksRef.current.has('cam')) {
        agoraClient.publish(localCameraTrack).then(() => {
          publishedTracksRef.current.add('cam');
        }).catch(() => {});
      }
    }
  }, [isScreenSharing, localCameraTrack, isJoined, agoraClient]);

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
