/** App bridge 响应（hybirdapp-plugin.js 协议） */
export interface AppBridgeResponse<T = unknown> {
  errno: number;
  error?: string;
  data?: T;
  api?: string;
}

export interface VoiceRoomInfo {
  roomId: number;
  roomCode: number;
  name: string;
}

/** 语音房内身份（queryRoleInRoom） */
export type RoomRole = 'owner' | 'admin' | 'member';

export type RoomType = 'normal' | 'chatRoom';

export interface RoomRoleInfo {
  roomId: string;
  roomType: RoomType;
  role: RoomRole;
}

export interface RtcAudioInfo {
  roomId: string;
  roomType: RoomType;
  musicId: number;
}

export interface MicStateInfo {
  roomId: string;
  roomType: RoomType;
  /** 1 开启 | 0 关闭 */
  enabled: number;
  /** 0 全部频道 | 1 组队频道 */
  voiceMode: number;
}

export interface AIGameDeviceInfo {
  timestamp: number;
  windowIns?: {
    top: number;
    left: number;
    bottom: number;
    right: number;
  };
}

export interface HybirdAppBridge {
  inApp(tag?: string): boolean;
  getToken(): Promise<AppBridgeResponse<{ token: string }>>;
  copy(textStr: string): Promise<AppBridgeResponse>;
  finish(): Promise<AppBridgeResponse>;
  voiceRoomInfo(): Promise<AppBridgeResponse<VoiceRoomInfo>>;

  /* 以下 @since Loong 1.7.10；低版本收到未知 api 不会回调，调用方必须自己限时 */
  queryRoleInRoom?(roomId: string, roomType?: RoomType): Promise<AppBridgeResponse<RoomRoleInfo>>;
  playRtcAudio?(
    roomId: string,
    roomType: RoomType,
    musicId: number,
    url: string,
    loop: number,
    publish: number,
    volume: number,
  ): Promise<AppBridgeResponse<RtcAudioInfo>>;
  finishRtcAudio?(
    roomId: string,
    roomType: RoomType,
    musicId: number,
  ): Promise<AppBridgeResponse<RtcAudioInfo>>;
  setRtcAudioVolume?(
    roomId: string,
    roomType: RoomType,
    musicId: number,
    volume: number,
  ): Promise<AppBridgeResponse<RtcAudioInfo>>;
  queryMicState?(roomId: string, roomType?: RoomType): Promise<AppBridgeResponse<MicStateInfo>>;
  switchMicState?(
    roomId: string,
    roomType: RoomType,
    enabled: number,
    voiceMode: number,
    isUserOperate: number,
  ): Promise<AppBridgeResponse<MicStateInfo>>;
  willEnterForeground(back: () => void): void;
  didEnterBackground(back: () => void): void;
  willResume(back: () => void): void;
  willPause(back: () => void): void;
  im(back: (data: unknown) => void): void;
  onAIGameDevice(back: (data: AIGameDeviceInfo) => void): void;
}

declare global {
  interface Window {
    hybirdapp?: HybirdAppBridge;
  }
}

export {};
