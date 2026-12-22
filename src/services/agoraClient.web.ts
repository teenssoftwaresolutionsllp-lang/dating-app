import type {
  IRtcEngine,
  RtcSurfaceView as RtcSurfaceViewType,
} from "react-native-agora";

export type { IRtcEngine, RtcSurfaceViewType };

export enum ChannelProfileType {
  ChannelProfileCommunication = 0,
  ChannelProfileLiveBroadcasting = 1,
}

export enum ClientRoleType {
  ClientRoleBroadcaster = 1,
  ClientRoleAudience = 2,
}

export function getAgora(): null {
  return null;
}

export function isAgoraSupported(): false {
  return false;
}

export function createSafeAgoraEngine(): IRtcEngine | null {
  return null;
}
