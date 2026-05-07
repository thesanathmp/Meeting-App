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
        }

        if (cancelled) return;

        // Join the new channel
        await agoraClient.join(appId, channel, token, uid);
        if (!cancelled) {
          joinedChannelRef.current = channel;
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
      }
    };
  }, [agoraClient]);

  // 2. Setup Local Tracks
  const { localMicrophoneTrack } = useLocalMicrophoneTrack(isMicOn);
  const { localCameraTrack } = useLocalCameraTrack(isVideoOn);

  // 3. Publish tracks when joined and tracks are ready
  useEffect(() => {
    if (!joinedChannelRef.current || !activeConnection || !token) return;
    
    const tracksToPublish = [localMicrophoneTrack, localCameraTrack].filter(Boolean);
    if (tracksToPublish.length === 0) return;

    const publishTracks = async () => {
      try {
        await agoraClient.publish(tracksToPublish as any[]);
      } catch (err) {
        // Track may already be published
      }
    };

    publishTracks();
  }, [localMicrophoneTrack, localCameraTrack, activeConnection, token, agoraClient, channel]);

  // 4. Remote Users
  const remoteUsers = useRemoteUsers();

  // 5. Screen Share Logic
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
    if (!isScreenSharing && localCameraTrack && activeConnection && token && joinedChannelRef.current) {
      agoraClient.publish(localCameraTrack).catch(() => {});
    }
  }, [isScreenSharing, localCameraTrack, activeConnection, token, agoraClient]);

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
