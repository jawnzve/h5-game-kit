import type {
  AIGameDeviceInfo,
  AppBridgeResponse,
  MicStateInfo,
  RoomRoleInfo,
  RoomType,
  RtcAudioInfo,
  VoiceRoomInfo,
} from './types';

function bridge(): Window['hybirdapp'] | undefined {
  return typeof window !== 'undefined' ? window.hybirdapp : undefined;
}

export function isInApp(tag = 'loong'): boolean {
  return bridge()?.inApp?.(tag) ?? false;
}

export function isBridgeAvailable(): boolean {
  const b = bridge();
  return Boolean(b && typeof b.getToken === 'function');
}

export async function getToken(): Promise<string | null> {
  const b = bridge();
  if (!b?.getToken) return null;
  try {
    const res = await b.getToken();
    if (res.errno === 0 || res.errno === 200) {
      return res.data?.token ?? null;
    }
  } catch {
    /* WebView 外或超时 */
  }
  return null;
}

export async function getVoiceRoomInfo(): Promise<VoiceRoomInfo | null> {
  const b = bridge();
  if (!b?.voiceRoomInfo) return null;
  try {
    const res = await b.voiceRoomInfo();
    if (res.errno === 0 || res.errno === 200) {
      return res.data ?? null;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function onIM(callback: (data: unknown) => void): void {
  bridge()?.im?.(callback);
}

export function onAIGameDevice(callback: (info: AIGameDeviceInfo) => void): void {
  const b = bridge();
  if (!b?.onAIGameDevice) return;
  b.onAIGameDevice(callback);
  const pending = window.__pendingAIGameDevice;
  if (pending !== undefined) {
    window.__pendingAIGameDevice = undefined;
    callback(pending as AIGameDeviceInfo);
  }
}

export function onWillEnterForeground(callback: () => void): void {
  bridge()?.willEnterForeground?.(callback);
}

export function onDidEnterBackground(callback: () => void): void {
  bridge()?.didEnterBackground?.(callback);
}

/* 较新 App 桥（身份 / RTC / 麦克风 / 用户面板等）。老 App 不会回调，所以自己限时。按桥独立判断是否支持。 */
const NEW_BRIDGE_TIMEOUT_MS = 1500;
const ROOM_TYPE: RoomType = 'chatRoom';

export type BridgeOutcome<T> =
  | { kind: 'ok'; data: T | null }
  | { kind: 'error'; errno: number; error?: string }
  | { kind: 'timeout' };

function isOkErrno(errno: unknown): boolean {
  return errno === 0 || errno === 200;
}

async function callLimited<T>(
  run: (() => Promise<AppBridgeResponse<T>>) | null,
): Promise<BridgeOutcome<T>> {
  if (!run) return { kind: 'timeout' };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<BridgeOutcome<T>>((resolve) => {
    timer = setTimeout(() => resolve({ kind: 'timeout' }), NEW_BRIDGE_TIMEOUT_MS);
  });

  const call = run()
    .then<BridgeOutcome<T>>((res) =>
      isOkErrno(res?.errno)
        ? { kind: 'ok', data: res?.data ?? null }
        : { kind: 'error', errno: res?.errno ?? -1, error: res?.error },
    )
    .catch<BridgeOutcome<T>>((e) => {
      const res = e as AppBridgeResponse<T> | undefined;
      if (res && typeof res.errno === 'number') {
        return { kind: 'error', errno: res.errno, error: res.error };
      }
      return { kind: 'timeout' };
    });

  const out = await Promise.race([call, timeout]);
  clearTimeout(timer);
  return out;
}

export function queryRoleInRoom(roomId: string): Promise<BridgeOutcome<RoomRoleInfo>> {
  const b = bridge();
  const api = b?.queryRoleInRoom;
  return callLimited(api ? () => api.call(b, roomId, ROOM_TYPE) : null);
}

export function playRtcAudio(
  roomId: string,
  musicId: number,
  url: string,
  loop: boolean,
  volume: number,
): Promise<BridgeOutcome<RtcAudioInfo>> {
  const b = bridge();
  const api = b?.playRtcAudio;
  return callLimited(
    api ? () => api.call(b, roomId, ROOM_TYPE, musicId, url, loop ? 1 : 0, 0, volume) : null,
  );
}

export function finishRtcAudio(
  roomId: string,
  musicId: number,
): Promise<BridgeOutcome<RtcAudioInfo>> {
  const b = bridge();
  const api = b?.finishRtcAudio;
  return callLimited(api ? () => api.call(b, roomId, ROOM_TYPE, musicId) : null);
}

export function setRtcAudioVolume(
  roomId: string,
  musicId: number,
  volume: number,
): Promise<BridgeOutcome<RtcAudioInfo>> {
  const b = bridge();
  const api = b?.setRtcAudioVolume;
  return callLimited(api ? () => api.call(b, roomId, ROOM_TYPE, musicId, volume) : null);
}

export function queryMicState(roomId: string): Promise<BridgeOutcome<MicStateInfo>> {
  const b = bridge();
  const api = b?.queryMicState;
  return callLimited(api ? () => api.call(b, roomId, ROOM_TYPE) : null);
}

export function switchMicState(
  roomId: string,
  enabled: boolean,
  voiceMode: number,
): Promise<BridgeOutcome<MicStateInfo>> {
  const b = bridge();
  const api = b?.switchMicState;
  /* needSendIm=0：不发麦序 IM */
  return callLimited(
    api ? () => api.call(b, roomId, ROOM_TYPE, enabled ? 1 : 0, voiceMode, 1, 0) : null,
  );
}

/** 打开用户面板。userInfo 传对象或 JSON 字符串。 */
export function openPersonalPanel(
  userId: string,
  userInfo: Record<string, unknown> | string = {},
  from = 'h5-game',
  followSource = 0,
): Promise<BridgeOutcome<unknown>> {
  const b = bridge();
  const api = b?.personalPanel;
  const info = typeof userInfo === 'string' ? userInfo : JSON.stringify(userInfo ?? {});
  return callLimited(
    api ? () => api.call(b, userId, info, from, followSource) : null,
  );
}

export async function closeWebView(): Promise<AppBridgeResponse | null> {
  const b = bridge();
  if (!b?.finish) return null;
  try {
    return await b.finish();
  } catch {
    return null;
  }
}
