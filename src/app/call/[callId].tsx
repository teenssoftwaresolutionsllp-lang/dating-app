import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  PermissionsAndroid,
  Image,
  ActivityIndicator,
  BackHandler,
  Modal,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Camera } from 'expo-camera';
import { useTranslation } from 'react-i18next';
import {
  getAgoraVideoView,
  isAgoraSupported,
  createSafeAgoraEngine,
  ChannelProfileType,
  ClientRoleType,
  RenderModeType,
  OrientationMode,
  RemoteVideoState,
  type IRtcEngine,
} from '../../services/agoraClient';
import { callApi } from '../../services/callApi';
import { socketService } from '../../services/socketService';
import { authStorage } from '../../services/authStorage';
import { blockUser, reportUser } from '../../services/matchApi';

export default function CallScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    callId: string;
    channelName: string;
    token: string;
    appId: string;
    uid: string;
    callType: 'audio' | 'video';
    partnerId?: string;
    matchName?: string;
    matchAvatar?: string;
    isCaller?: string;
  }>();

  const {
    callId,
    channelName,
    token,
    appId,
    uid,
    callType = 'video',
    partnerId: initialPartnerId,
    matchName = 'Match',
    matchAvatar,
  } = params;

  const isCaller = params.isCaller !== 'false';
  const isVideoCall = callType === 'video';
  const engine = useRef<IRtcEngine | null>(null);
  const eventHandlerRef = useRef<Record<string, any> | null>(null);
  const cleanedUpRef = useRef(false);

  const agoraSupported = isAgoraSupported();
  const AgoraVideoView = getAgoraVideoView();

  const [callStatus, setCallStatus] = useState<
    'ringing' | 'connected' | 'ended' | 'rejected' | 'missed'
  >(isCaller ? 'ringing' : 'connected');
  const [statusMessage, setStatusMessage] = useState<string>(
    isCaller ? t('errors.callRinging') : t('errors.callConnecting')
  );

  const [joined, setJoined] = useState(false);
  const [remoteUid, setRemoteUid] = useState<number | null>(
    agoraSupported ? null : (isCaller ? null : 1001)
  );
  const [isMuted, setIsMuted] = useState(false);
  const [isLocalVideoMuted, setIsLocalVideoMuted] = useState(!isVideoCall);
  const [isRemoteVideoOff, setIsRemoteVideoOff] = useState(false);
  const [isSwapped, setIsSwapped] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(isVideoCall);
  const [callDuration, setCallDuration] = useState(0);
  const callDurationRef = useRef(0);
  const [initError, setInitError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [resolvedPartnerId, setResolvedPartnerId] = useState<string | null>(
    initialPartnerId && initialPartnerId.trim().length > 0 ? initialPartnerId.trim() : null
  );
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [isSubmittingSafety, setIsSubmittingSafety] = useState(false);

  const cleanupRtcEngine = useCallback(() => {
    if (cleanedUpRef.current) return;
    cleanedUpRef.current = true;
    if (engine.current) {
      try {
        if (isVideoCall) {
          engine.current.stopPreview();
        }
      } catch { }
      try {
        engine.current.leaveChannel();
      } catch { }
      try {
        if (eventHandlerRef.current) {
          engine.current.unregisterEventHandler(eventHandlerRef.current);
          eventHandlerRef.current = null;
        }
      } catch { }
    }
  }, [isVideoCall]);

  // Poll call state for the caller (wait for receiver to accept, reject, or time out)
  useEffect(() => {
    if (!callId || callStatus !== 'ringing') return;

    let active = true;
    let pollCount = 0;
    const maxPolls = 18; // ~30 seconds timeout

    const checkStatus = async () => {
      try {
        pollCount += 1;
        const res = await callApi.getCallStatus(callId);
        if (!active || !res) return;

        if (res.status === 'accepted') {
          setCallStatus('connected');
          setStatusMessage(t('errors.callConnected'));
          if (!agoraSupported) {
            setJoined(true);
            setRemoteUid(1001);
          }
          return;
        }

        if (res.status === 'rejected') {
          setCallStatus('rejected');
          setStatusMessage(t('errors.callDeclined'));
          setTimeout(() => {
            if (active) router.back();
          }, 1800);
          return;
        }

        if (res.status === 'missed' || pollCount >= maxPolls) {
          setCallStatus('missed');
          setStatusMessage(t('errors.userUnavailable'));
          setTimeout(() => {
            if (active) router.back();
          }, 2400);
          return;
        }

        if (res.status === 'ended') {
          setCallStatus('ended');
          setStatusMessage(t('errors.callEnded'));
          setTimeout(() => {
            if (active) router.back();
          }, 1500);
          return;
        }
      } catch (err) {
        console.warn('Call status check error:', err);
      }
    };

    const interval = setInterval(checkStatus, 1700);
    checkStatus();

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [callId, callStatus, matchName, agoraSupported]);

  // Poll call state while connected so both parties immediately exit when either ends the call
  useEffect(() => {
    if (!callId || callStatus !== 'connected') return;

    let active = true;
    const checkConnectedStatus = async () => {
      try {
        const res = await callApi.getCallStatus(callId);
        if (!active || !res) return;

        if (res.status === 'ended' || res.status === 'rejected' || res.status === 'missed') {
          setCallStatus('ended');
          setStatusMessage(t('errors.callEnded'));
          setTimeout(() => {
            if (active) router.back();
          }, 1200);
        }
      } catch (err) {
        // silent
      }
    };

    const interval = setInterval(checkConnectedStatus, 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [callId, callStatus]);

  // Real-time WebSocket call_status listener (reject / end / accept)
  useEffect(() => {
    if (!callId) return;

    let active = true;
    const unsubscribe = socketService.onCallStatus((data) => {
      if (!active || data.callId !== callId) return;

      if (data.action === 'accept') {
        setCallStatus('connected');
        setStatusMessage('Connected');
        if (!agoraSupported) {
          setJoined(true);
          setRemoteUid(1001);
        }
      } else if (data.action === 'reject') {
        setCallStatus('rejected');
        setStatusMessage(`Call declined by ${matchName}`);
        setTimeout(() => {
          if (active) router.back();
        }, 1800);
      } else if (data.action === 'end') {
        cleanupRtcEngine();
        setCallStatus('ended');
        setStatusMessage('Call ended');
        setTimeout(() => {
          if (active) router.back();
        }, 1200);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [callId, matchName, agoraSupported]);

  // Timer counter (only runs when actively connected)
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (callStatus === 'connected' && (joined || remoteUid)) {
      timer = setInterval(() => {
        setCallDuration((prev) => {
          const next = prev + 1;
          callDurationRef.current = next;
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [callStatus, joined, remoteUid]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Handle hardware back button
  useEffect(() => {
    const onBackPress = () => {
      handleEndCall();
      return true;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => subscription.remove();
  }, [callId, callDuration]);

  // Resolve partner user ID from call status if not passed in route params
  useEffect(() => {
    if (resolvedPartnerId || !callId) return;
    let active = true;
    void (async () => {
      try {
        const [myId, statusRes] = await Promise.all([
          authStorage.getUserId(),
          callApi.getCallStatus(callId),
        ]);
        if (!active || !statusRes) return;
        const candidateId =
          statusRes.callerId && statusRes.callerId !== myId
            ? statusRes.callerId
            : statusRes.receiverId && statusRes.receiverId !== myId
              ? statusRes.receiverId
              : null;
        if (candidateId) {
          setResolvedPartnerId(candidateId);
        }
      } catch {
        // silent
      }
    })();
    return () => {
      active = false;
    };
  }, [callId, resolvedPartnerId]);

  const requestPermissions = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const perms = isVideoCall
          ? [
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            PermissionsAndroid.PERMISSIONS.CAMERA,
          ]
          : [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
        const results = await PermissionsAndroid.requestMultiple(perms);
        const allGranted = perms.every(
          (perm) => results[perm] === PermissionsAndroid.RESULTS.GRANTED
        );
        return allGranted;
      } catch (err) {
        console.warn('Android permissions error:', err);
        return false;
      }
    }

    if (Platform.OS === 'ios') {
      try {
        const micRes = await Camera.requestMicrophonePermissionsAsync();
        if (micRes.status !== 'granted') {
          return false;
        }
        if (isVideoCall) {
          const camRes = await Camera.requestCameraPermissionsAsync();
          if (camRes.status !== 'granted') {
            return false;
          }
        }
        return true;
      } catch (err) {
        console.warn('iOS permissions error:', err);
        return false;
      }
    }

    return true;
  };

  useEffect(() => {
    let isMounted = true;
    cleanedUpRef.current = false;

    const setupRTC = async () => {
      try {
        const hasPermissions = await requestPermissions();
        if (!hasPermissions) {
          if (isMounted) {
            setPermissionDenied(true);
            setInitError(
              isVideoCall
                ? 'Camera and microphone permissions are required for video calls. Please enable them in Settings.'
                : 'Microphone permission is required for voice calls. Please enable it in Settings.'
            );
          }
          return;
        }

        if (!appId || !token || !channelName) {
          if (isMounted) {
            setInitError(t('errors.callFailed'));
          }
          return;
        }

        // Expo Go or unlinked environment fallback
        if (!agoraSupported || appId === 'dev_mock_agora_app_id') {
          if (isMounted && !isCaller) {
            setJoined(true);
            setRemoteUid(1001);
          }
          return;
        }

        const rtcEngine = createSafeAgoraEngine();
        if (!rtcEngine) {
          if (isMounted && !isCaller) {
            setJoined(true);
            setRemoteUid(1001);
          }
          return;
        }

        engine.current = rtcEngine;
        rtcEngine.initialize({ appId });

        const handler = {
          onJoinChannelSuccess: () => {
            if (isMounted) setJoined(true);
          },
          onUserJoined: (_connection: any, uId: number) => {
            if (isMounted) {
              setRemoteUid(uId);
              setIsRemoteVideoOff(false);
              setCallStatus('connected');
            }
          },
          onUserOffline: (_connection: any, _uId: number) => {
            if (isMounted) {
              setRemoteUid(null);
              void handleEndCall();
            }
          },
          onRemoteVideoStateChanged: (
            _connection: any,
            _remoteUid: number,
            state: number
          ) => {
            if (!isMounted) return;
            if (state === RemoteVideoState.RemoteVideoStateStopped) {
              setIsRemoteVideoOff(true);
            } else if (
              state === RemoteVideoState.RemoteVideoStateDecoding ||
              state === RemoteVideoState.RemoteVideoStateStarting
            ) {
              setIsRemoteVideoOff(false);
            }
          },
          onUserMuteVideo: (_connection: any, _remoteUid: number, muted: boolean) => {
            if (isMounted) {
              setIsRemoteVideoOff(muted);
            }
          },
          onError: (errCode: number) => {
            console.warn('Agora RTC Error:', errCode);
            if (
              isMounted &&
              (errCode === 101 || errCode === 109 || errCode === 110 || errCode === -102)
            ) {
              setInitError(`Call connection failed (Agora code ${errCode}).`);
            }
          },
        };

        eventHandlerRef.current = handler;
        rtcEngine.registerEventHandler(handler);

        rtcEngine.setChannelProfile(ChannelProfileType.ChannelProfileLiveBroadcasting);
        rtcEngine.setClientRole(ClientRoleType.ClientRoleBroadcaster);

        rtcEngine.enableAudio();
        rtcEngine.setDefaultAudioRouteToSpeakerphone(isVideoCall);

        if (isVideoCall) {
          rtcEngine.enableVideo();
          rtcEngine.setVideoEncoderConfiguration({
            dimensions: { width: 720, height: 1280 },
            frameRate: 15,
            orientationMode: OrientationMode.OrientationModeFixedPortrait,
          });
          rtcEngine.startPreview();
        }

        rtcEngine.joinChannel(token, channelName, Number(uid) || 0, {
          clientRoleType: ClientRoleType.ClientRoleBroadcaster,
          publishCameraTrack: isVideoCall,
          publishMicrophoneTrack: true,
          autoSubscribeAudio: true,
          autoSubscribeVideo: isVideoCall,
        });
      } catch (error: any) {
        if (isMounted) {
          setInitError(error?.message || 'Failed to initialize Agora RTC');
        }
      }
    };

    void setupRTC();

    return () => {
      isMounted = false;
      cleanupRtcEngine();
    };
  }, []);

  const toggleMute = () => {
    if (engine.current) {
      engine.current.muteLocalAudioStream(!isMuted);
    }
    setIsMuted(!isMuted);
  };

  const toggleVideo = () => {
    if (!isVideoCall) return;
    const nextMuted = !isLocalVideoMuted;
    if (engine.current) {
      engine.current.muteLocalVideoStream(nextMuted);
      engine.current.enableLocalVideo(!nextMuted);
      if (nextMuted) {
        engine.current.stopPreview();
      } else {
        engine.current.startPreview();
      }
      engine.current.updateChannelMediaOptions({
        publishCameraTrack: !nextMuted,
      });
    }
    setIsLocalVideoMuted(nextMuted);
  };

  const switchCamera = () => {
    if (engine.current && isVideoCall && !isLocalVideoMuted) {
      engine.current.switchCamera();
    }
  };

  const toggleSpeaker = () => {
    if (engine.current) {
      engine.current.setEnableSpeakerphone(!isSpeakerOn);
    }
    setIsSpeakerOn(!isSpeakerOn);
  };

  const handleEndCall = async () => {
    try {
      if (callId) {
        const finalDuration = callDurationRef.current || callDuration;
        await callApi.endCall(callId, finalDuration);
      }
    } catch (err) {
      console.warn('End call API error:', err);
    } finally {
      cleanupRtcEngine();
      router.back();
    }
  };

  const handleSafetyAction = async (mode: 'report_and_block' | 'block_only', reason?: string) => {
    if (isSubmittingSafety) return;
    const targetId = resolvedPartnerId;
    if (!targetId) {
      Alert.alert('Safety Action', 'Unable to identify the other user right now.');
      setShowSafetyModal(false);
      return;
    }

    try {
      setIsSubmittingSafety(true);
      if (mode === 'report_and_block' && reason) {
        await reportUser(
          targetId,
          reason,
          `Reported during ${isVideoCall ? 'video' : 'voice'} call (${callId || 'unknown'})`
        );
      }
      await blockUser(targetId);
      setShowSafetyModal(false);
      await handleEndCall();
    } catch (err: any) {
      Alert.alert('Action Failed', err?.message || 'Could not complete safety action.');
    } finally {
      setIsSubmittingSafety(false);
    }
  };

  if (initError) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={60} color="#EF4444" />
        <Text style={styles.errorTitle}>{t('calls.callFailed')}</Text>
        <Text style={styles.errorMessage}>{initError}</Text>
        <View style={styles.errorActionsRow}>
          {permissionDenied && (
            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => void Linking.openSettings()}
            >
              <Text style={styles.backBtnText}>Open Settings</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>{t('calls.goBack')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const defaultAvatar =
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';

  const renderRemoteParticipant = (isMainView: boolean) => {
    if (!agoraSupported || !AgoraVideoView) {
      if (!remoteUid) {
        return (
          <View style={isMainView ? styles.waitingContainer : styles.simulatedLocalVideo}>
            <ActivityIndicator size={isMainView ? 'large' : 'small'} color="#EC4899" />
            {isMainView && (
              <Text style={styles.waitingText}>{t('calls.connectingTo', { name: matchName })}</Text>
            )}
          </View>
        );
      }
      return (
        <View style={styles.simulatedVideoWrapper}>
          <Image
            source={{ uri: matchAvatar || defaultAvatar }}
            style={styles.simulatedVideoBg}
            blurRadius={10}
          />
          <View style={styles.simulatedVideoOverlay}>
            <Image
              source={{ uri: matchAvatar || defaultAvatar }}
              style={isMainView ? styles.simulatedAvatar : styles.pipAvatar}
            />
            {isMainView && <Text style={styles.simulatedMatchName}>{matchName}</Text>}
          </View>
        </View>
      );
    }

    if (!remoteUid) {
      return (
        <View style={isMainView ? styles.waitingContainer : styles.simulatedLocalVideo}>
          <ActivityIndicator
            size={isMainView ? 'large' : 'small'}
            color="#EC4899"
            style={isMainView ? { marginBottom: 16 } : undefined}
          />
          {isMainView && (
            <Text style={styles.waitingText}>{t('calls.connectingTo', { name: matchName })}</Text>
          )}
        </View>
      );
    }

    if (isRemoteVideoOff) {
      return (
        <View style={isMainView ? styles.cameraOffMainContainer : styles.simulatedLocalVideo}>
          <Image
            source={{ uri: matchAvatar || defaultAvatar }}
            style={isMainView ? styles.simulatedAvatar : styles.pipAvatar}
          />
          {isMainView ? (
            <>
              <Text style={styles.simulatedMatchName}>{matchName}</Text>
              <Text style={styles.cameraOffSubtext}>Camera is off</Text>
            </>
          ) : (
            <Text style={styles.simulatedLocalText}>Cam Off</Text>
          )}
        </View>
      );
    }

    return (
      <AgoraVideoView
        key={`remote-${remoteUid}-${isMainView ? 'main' : 'pip'}`}
        style={isMainView ? styles.remoteVideo : styles.localVideo}
        canvas={{ uid: remoteUid, renderMode: RenderModeType.RenderModeHidden }}
        {...(Platform.OS === 'ios' && !isMainView ? { zOrderMediaOverlay: true } : {})}
      />
    );
  };

  const renderLocalParticipant = (isMainView: boolean) => {
    if (isLocalVideoMuted) {
      return (
        <View style={isMainView ? styles.cameraOffMainContainer : styles.simulatedLocalVideo}>
          <Ionicons name="videocam-off" size={isMainView ? 48 : 28} color="#94A3B8" />
          <Text style={isMainView ? styles.cameraOffSubtext : styles.simulatedLocalText}>
            {isMainView ? 'Your camera is off' : 'Camera Off'}
          </Text>
        </View>
      );
    }

    if (!agoraSupported || !AgoraVideoView) {
      return (
        <View style={styles.simulatedLocalVideo}>
          <Ionicons name="person" size={isMainView ? 48 : 32} color="#FFF" />
          <Text style={styles.simulatedLocalText}>{t('calls.you')}</Text>
        </View>
      );
    }

    return (
      <AgoraVideoView
        key={`local-${isMainView ? 'main' : 'pip'}`}
        style={isMainView ? styles.remoteVideo : styles.localVideo}
        canvas={{ uid: 0, renderMode: RenderModeType.RenderModeHidden }}
        {...(Platform.OS === 'ios' && !isMainView ? { zOrderMediaOverlay: true } : {})}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Dev / Expo Go Info Badge */}
      {!agoraSupported && (
        <View style={styles.expoGoBanner}>
          <Ionicons name="information-circle" size={16} color="#FBBF24" />
          <Text style={styles.expoGoBannerText}>
            {t('calls.expoGoNotice')}
          </Text>
        </View>
      )}

      {/* Ringing or Inactive Call Status Overlay */}
      {callStatus !== 'connected' ? (
        <View style={styles.ringingContainer}>
          <View style={styles.ringingAvatarContainer}>
            <Image
              source={{ uri: matchAvatar || defaultAvatar }}
              style={styles.ringingAvatar}
            />
            {callStatus === 'ringing' && (
              <ActivityIndicator
                size="large"
                color="#EC4899"
                style={styles.ringingSpinner}
              />
            )}
          </View>
          <Text style={styles.ringingMatchName}>{matchName}</Text>
          <Text
            style={[
              styles.ringingStatusText,
              callStatus === 'rejected' && styles.errorText,
              callStatus === 'missed' && styles.warningText,
            ]}
          >
            {statusMessage}
          </Text>

          {/* End / Cancel Call Button */}
          <View style={styles.ringingControls}>
            <TouchableOpacity
              style={styles.cancelCallBtn}
              onPress={handleEndCall}
              activeOpacity={0.8}
            >
              <Ionicons name="call" size={32} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.cancelCallLabel}>
              {callStatus === 'ringing' ? t('common.cancel') : t('calls.goBack')}
            </Text>
          </View>
        </View>
      ) : isVideoCall ? (
        <View style={styles.videoContainer}>
          <View style={{ flex: 1, position: 'relative' }}>
            {isSwapped ? renderLocalParticipant(true) : renderRemoteParticipant(true)}
            <View style={styles.floatingVideoHeader} pointerEvents="box-none">
              <Text style={styles.floatingVideoName} numberOfLines={1}>
                {isSwapped ? t('calls.you') : matchName}
              </Text>
              <View style={styles.durationBadge}>
                <View style={styles.durationDot} />
                <Text style={styles.durationBadgeText}>{formatTimer(callDuration)}</Text>
              </View>
            </View>
          </View>

          {/* In-Call Safety Shield (Top-Left) */}
          <TouchableOpacity
            style={styles.safetyPillBtn}
            onPress={() => setShowSafetyModal(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="shield-checkmark" size={16} color="#FCA5A5" />
            <Text style={styles.safetyPillText}>Safety</Text>
          </TouchableOpacity>

          {/* Tap-to-Swap Picture-in-Picture View (Top-Right) */}
          <TouchableOpacity
            style={styles.localVideoContainer}
            activeOpacity={0.9}
            onPress={() => setIsSwapped((prev) => !prev)}
          >
            {isSwapped ? renderRemoteParticipant(false) : renderLocalParticipant(false)}
            <View style={styles.swapHintBadge}>
              <Ionicons name="swap-horizontal" size={12} color="#FFF" />
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.audioContainer}>
          <TouchableOpacity
            style={styles.safetyPillBtn}
            onPress={() => setShowSafetyModal(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="shield-checkmark" size={16} color="#FCA5A5" />
            <Text style={styles.safetyPillText}>Safety</Text>
          </TouchableOpacity>
          <Image
            source={{ uri: matchAvatar || defaultAvatar }}
            style={styles.avatar}
          />
          <Text style={styles.matchName}>{matchName}</Text>
          <Text style={styles.timerText}>
            {remoteUid || joined
              ? formatTimer(callDuration)
              : t('calls.connectingTo', { name: matchName })}
          </Text>
        </View>
      )}

      {/* Floating Control Dock (Visible when Connected) */}
      {callStatus === 'connected' && (
        <View style={styles.controlBar}>
          <TouchableOpacity
            style={[styles.controlBtn, isMuted && styles.activeControlBtn]}
            onPress={toggleMute}
            activeOpacity={0.8}
          >
            <Ionicons name={isMuted ? 'mic-off' : 'mic'} size={24} color="#FFF" />
          </TouchableOpacity>

          {isVideoCall && (
            <TouchableOpacity
              style={[styles.controlBtn, isLocalVideoMuted && styles.activeControlBtn]}
              onPress={toggleVideo}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isLocalVideoMuted ? 'videocam-off' : 'videocam'}
                size={24}
                color="#FFF"
              />
            </TouchableOpacity>
          )}

          {isVideoCall && !isLocalVideoMuted && (
            <TouchableOpacity
              style={styles.controlBtn}
              onPress={switchCamera}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-reverse" size={24} color="#FFF" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.controlBtn, isSpeakerOn && styles.speakerActiveBtn]}
            onPress={toggleSpeaker}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isSpeakerOn ? 'volume-high' : 'volume-mute'}
              size={24}
              color="#FFF"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.endCallBtn}
            onPress={handleEndCall}
            activeOpacity={0.8}
          >
            <Ionicons name="call" size={28} color="#FFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* In-Call Safety / Report & Block Modal */}
      <Modal
        visible={showSafetyModal}
        transparent
        animationType="fade"
        onRequestClose={() => !isSubmittingSafety && setShowSafetyModal(false)}
      >
        <View style={styles.safetyModalBackdrop}>
          <View style={styles.safetyModalCard}>
            <View style={styles.safetyModalHeader}>
              <Ionicons name="shield-checkmark" size={24} color="#F87171" />
              <Text style={styles.safetyModalTitle}>Call Safety Options</Text>
            </View>
            <Text style={styles.safetyModalSubtitle}>
              Report or block {matchName}. Blocking ends the call immediately.
            </Text>

            <TouchableOpacity
              style={styles.safetyActionBtn}
              disabled={isSubmittingSafety}
              onPress={() => void handleSafetyAction('report_and_block', 'inappropriate_content')}
            >
              <Ionicons name="flag" size={18} color="#FCA5A5" />
              <Text style={styles.safetyActionText}>Report Nudity / Explicit Content & End</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.safetyActionBtn}
              disabled={isSubmittingSafety}
              onPress={() => void handleSafetyAction('report_and_block', 'harassment')}
            >
              <Ionicons name="warning" size={18} color="#FCA5A5" />
              <Text style={styles.safetyActionText}>Report Harassment / Abuse & End</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.safetyActionBtn}
              disabled={isSubmittingSafety}
              onPress={() => void handleSafetyAction('report_and_block', 'scam_or_fake')}
            >
              <Ionicons name="alert-circle" size={18} color="#FCA5A5" />
              <Text style={styles.safetyActionText}>Report Scam / Fake Profile & End</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.safetyActionBtn, styles.safetyBlockOnlyBtn]}
              disabled={isSubmittingSafety}
              onPress={() => void handleSafetyAction('block_only')}
            >
              <Ionicons name="ban" size={18} color="#FFF" />
              <Text style={styles.safetyBlockOnlyText}>Block {matchName} & End Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.safetyCancelBtn}
              disabled={isSubmittingSafety}
              onPress={() => setShowSafetyModal(false)}
            >
              <Text style={styles.safetyCancelText}>
                {isSubmittingSafety ? 'Submitting...' : t('common.cancel')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  expoGoBanner: {
    backgroundColor: '#78350F',
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 10,
  },
  expoGoBannerText: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'center',
  },
  ringingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  ringingAvatarContainer: {
    position: 'relative',
    marginBottom: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringingAvatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    borderColor: '#EC4899',
  },
  ringingSpinner: {
    position: 'absolute',
  },
  ringingMatchName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  ringingStatusText: {
    color: '#94A3B8',
    fontSize: 16,
    marginBottom: 48,
  },
  errorText: {
    color: '#EF4444',
    fontWeight: '600',
  },
  warningText: {
    color: '#F59E0B',
    fontWeight: '600',
  },
  ringingControls: {
    alignItems: 'center',
  },
  cancelCallBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '135deg' }],
    marginBottom: 8,
  },
  cancelCallLabel: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  backBtn: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  settingsBtn: {
    backgroundColor: '#EC4899',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  errorActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  backBtnText: {
    color: '#FFF',
    fontWeight: '600',
  },
  videoContainer: {
    flex: 1,
    position: 'relative',
  },
  remoteVideo: {
    flex: 1,
  },
  simulatedVideoWrapper: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  simulatedVideoBg: {
    ...StyleSheet.absoluteFill,
    opacity: 0.35,
  },
  simulatedVideoOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  simulatedAvatar: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 3,
    borderColor: '#EC4899',
    marginBottom: 16,
  },
  simulatedMatchName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  localVideoContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 105,
    height: 150,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#EC4899',
    elevation: 8,
    backgroundColor: '#1E293B',
    zIndex: 5,
  },
  localVideo: {
    flex: 1,
  },
  simulatedLocalVideo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#334155',
  },
  simulatedLocalText: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 4,
  },
  waitingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waitingText: {
    color: '#94A3B8',
    fontSize: 16,
  },
  audioContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    borderColor: '#EC4899',
    marginBottom: 24,
  },
  matchName: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
  },
  timerText: {
    color: '#94A3B8',
    fontSize: 16,
    letterSpacing: 1,
  },
  controlBar: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  controlBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeControlBtn: {
    backgroundColor: '#64748B',
  },
  speakerActiveBtn: {
    backgroundColor: '#3B82F6',
  },
  endCallBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '135deg' }],
  },
  floatingVideoHeader: {
    position: 'absolute',
    top: 46,
    left: 96,
    right: 132,
    alignItems: 'center',
    zIndex: 10,
  },
  floatingVideoName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    marginBottom: 6,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    gap: 6,
  },
  durationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  durationBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  pipAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#EC4899',
  },
  cameraOffMainContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    padding: 24,
  },
  cameraOffSubtext: {
    color: '#94A3B8',
    fontSize: 15,
    marginTop: 8,
  },
  swapHintBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: 10,
    padding: 4,
  },
  safetyPillBtn: {
    position: 'absolute',
    top: 46,
    left: 16,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(127, 29, 29, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  safetyPillText: {
    color: '#FEE2E2',
    fontSize: 12,
    fontWeight: '600',
  },
  safetyModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  safetyModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  safetyModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  safetyModalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  safetyModalSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  safetyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  safetyActionText: {
    color: '#FECACA',
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  safetyBlockOnlyBtn: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
    justifyContent: 'center',
    marginTop: 4,
  },
  safetyBlockOnlyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  safetyCancelBtn: {
    marginTop: 6,
    paddingVertical: 12,
    alignItems: 'center',
  },
  safetyCancelText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
});
