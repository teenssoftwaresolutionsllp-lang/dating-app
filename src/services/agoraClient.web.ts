export type IRtcEngine = any;
export type RtcSurfaceViewType = any;

export enum ChannelProfileType {
  ChannelProfileCommunication = 0,
  ChannelProfileLiveBroadcasting = 1,
}

export enum ClientRoleType {
  ClientRoleBroadcaster = 1,
  ClientRoleAudience = 2,
}

export function isAgoraAvailable(): boolean {
  return false;
}

export function createAgoraRtcEngine(): IRtcEngine | null {
  return null;
}

export function getRtcSurfaceView(): RtcSurfaceViewType | null {
  return null;
}
