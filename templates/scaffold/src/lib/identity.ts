/**
 * 解析「是谁、在哪个房间」。不发 join，也不认识各游戏的 Loading 文案。
 * sim 只认 URL。App 内问桥，失败不改走 sim。
 */
import { getToken, getVoiceRoomInfo, isBridgeAvailable, isInApp } from '@/bridge';

const BRIDGE_CALL_TIMEOUT_MS = 8000;

export type IdentityMode = 'sim' | 'bridge';

export interface ClientIdentity {
  mode: IdentityMode;
  userId: string;
  /** bridge：放进 authorize-token。sim 为空。 */
  token?: string;
  roomId: string;
}

export type IdentityErrorCode =
  | 'sim_userid_missing'
  | 'sim_room_missing'
  | 'bridge_unavailable'
  | 'bridge_token_empty'
  | 'bridge_room_empty'
  | 'bridge_token_timeout'
  | 'bridge_room_timeout'
  | 'bridge_token_callback_error'
  | 'bridge_room_callback_error';

export class IdentityError extends Error {
  code: IdentityErrorCode;

  constructor(code: IdentityErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
  }
}

export interface IdentityProgress {
  bridge_token?: 'passed' | 'failed';
  bridge_room?: 'passed' | 'failed';
}

function searchParams(): URLSearchParams {
  try {
    return new URLSearchParams(window.location.search);
  } catch {
    return new URLSearchParams();
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, code: IdentityErrorCode): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new IdentityError(code));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        window.clearTimeout(timer);
        reject(err instanceof IdentityError ? err : new IdentityError(
          code === 'bridge_token_timeout' ? 'bridge_token_callback_error' : 'bridge_room_callback_error',
        ));
      },
    );
  });
}

/** `?sim=1` 时使用。缺 simUserId 或 roomId 就失败。 */
export function resolveSimIdentity(): ClientIdentity {
  const params = searchParams();
  const userId = (params.get('simUserId') || '').trim();
  const roomId = (params.get('roomId') || '').trim();
  if (!userId) throw new IdentityError('sim_userid_missing', 'URL 缺少 simUserId');
  if (!roomId) throw new IdentityError('sim_room_missing', 'URL 缺少 roomId');
  return { mode: 'sim', userId, roomId };
}

async function resolveBridgeIdentity(
  timeoutMs: number,
  onProgress?: (update: IdentityProgress) => void,
): Promise<ClientIdentity> {
  if (!isBridgeAvailable()) {
    throw new IdentityError('bridge_unavailable', '桥不可用');
  }
  const ms = Math.max(1, Math.min(BRIDGE_CALL_TIMEOUT_MS, timeoutMs));

  const tokenResult = withTimeout(getToken(), ms, 'bridge_token_timeout').then(
    (token) => {
      const ok = !!token?.trim();
      onProgress?.({ bridge_token: ok ? 'passed' : 'failed' });
      return token;
    },
    (err: unknown) => {
      onProgress?.({ bridge_token: 'failed' });
      throw err;
    },
  );
  const roomResult = withTimeout(getVoiceRoomInfo(), ms, 'bridge_room_timeout').then(
    (room) => {
      const roomId = room?.roomId != null ? String(room.roomId).trim() : '';
      onProgress?.({ bridge_room: roomId ? 'passed' : 'failed' });
      return roomId;
    },
    (err: unknown) => {
      onProgress?.({ bridge_room: 'failed' });
      throw err;
    },
  );

  const [token, roomId] = await Promise.all([tokenResult, roomResult]);
  if (!token?.trim()) throw new IdentityError('bridge_token_empty', 'token 为空');
  if (!roomId) throw new IdentityError('bridge_room_empty', 'roomId 为空');
  return { mode: 'bridge', userId: '', token: token.trim(), roomId };
}

/**
 * `?sim=1` 走 sim。在 App 内走桥。其余抛 bridge_unavailable。
 */
export async function resolveIdentity(
  onProgress?: (update: IdentityProgress) => void,
  timeoutMs = BRIDGE_CALL_TIMEOUT_MS,
): Promise<ClientIdentity> {
  if (searchParams().get('sim') === '1') return resolveSimIdentity();
  if (isInApp('loong')) return resolveBridgeIdentity(timeoutMs, onProgress);
  throw new IdentityError('bridge_unavailable', '请在 App 内打开，或使用 ?sim=1&simUserId=…&roomId=…');
}
