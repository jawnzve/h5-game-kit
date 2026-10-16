/**
 * 进房检测。各游戏传入自己的对时、im-token、sync。
 * 8 秒到了不再发下一步；已经发出的请求按自己的 8 秒等到返回。
 * 通过后再等资源预加载，最多 5 秒。
 */
import { IdentityError, resolveIdentity, type ClientIdentity } from '@/lib/identity';
import { BootDeadlineError, createBootDeadline } from '@/lib/boot-deadline';
import {
  abortGameAssetPreload,
  startGameAssetPreload,
  waitGameAssetPreload,
} from '@/lib/asset-preload';
import {
  closePageAfterChannelFull,
  isChannelFullError,
  showChannelFullDialog,
} from '@/lib/channel-full';
import { fetchUserProfile, shouldFetchUserProfile, type UserProfile } from '@/services/user-profile';
import { fetchServerTime as fetchHealthTime } from '@/services/health';
import { applyServerTime as applyHealthTime } from '@/lib/server-time';
import type { LoadingFailCode } from '@/lib/loading-fail';

export interface RoomEntryApi {
  fetchServerTime?(timeoutMs: number): Promise<number>;
  applyServerTime?(serverTime: number): void;
  fetchImToken(identity: ClientIdentity, timeoutMs: number): Promise<{ userId?: string }>;
  /** 返回快照阶段。空大厅也要带回 ready，不能空着。 */
  fetchSync(identity: ClientIdentity, timeoutMs: number): Promise<{ stage?: string }>;
  isSignExpired?(err: unknown): boolean;
}

export interface RoomEntryResult {
  identity: ClientIdentity;
  userId: string;
  profile: UserProfile | null;
}

export class RoomEntryError extends Error {
  loadingCode: LoadingFailCode;

  constructor(loadingCode: LoadingFailCode, message?: string) {
    super(message ?? loadingCode);
    this.loadingCode = loadingCode;
  }
}

/** 语音房已满：对话框已经弹出，不要再画加载失败清单。 */
export class RoomEntryChannelFull extends Error {
  constructor() {
    super('channel_full');
  }
}

function codeOf(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) return String((err as { code?: string }).code ?? '');
  return '';
}

function asEntryError(err: unknown, fallback: LoadingFailCode): RoomEntryError {
  if (err instanceof RoomEntryError) return err;
  if (err instanceof BootDeadlineError) return new RoomEntryError(err.loadingCode);
  if (err instanceof IdentityError) return new RoomEntryError(err.code as LoadingFailCode, err.message);
  const code = codeOf(err);
  if (code === 'http_timeout') {
    if (fallback.startsWith('time_sync')) return new RoomEntryError('time_sync_http_timeout');
    if (fallback.startsWith('im_token') || fallback.startsWith('boot_timeout_im')) {
      return new RoomEntryError('im_token_http_timeout');
    }
    return new RoomEntryError('sync_http_timeout');
  }
  if (code === 'http_error') {
    if (fallback.startsWith('time_sync')) return new RoomEntryError('time_sync_http_error');
    if (fallback.startsWith('im_token')) return new RoomEntryError('im_token_http_error');
    return new RoomEntryError('sync_http_error');
  }
  if (code === 'time_sync_bad_response') return new RoomEntryError('time_sync_bad_response');
  if (code === 'sign_expired') {
    return new RoomEntryError(fallback.startsWith('sync') ? 'sync_sign_expired' : 'im_token_sign_expired');
  }
  return new RoomEntryError(fallback, err instanceof Error ? err.message : fallback);
}

export async function runRoomEntry(api: RoomEntryApi): Promise<RoomEntryResult> {
  const assets = startGameAssetPreload();
  const gate = createBootDeadline();
  const fetchTime = api.fetchServerTime ?? fetchHealthTime;
  const applyTime = api.applyServerTime ?? applyHealthTime;
  try {
    gate.assertCanStart('bridge_token');
    const timeout = gate.requestTimeoutMs();
    const [idOutcome, timeOutcome] = await Promise.allSettled([
      resolveIdentity(undefined, timeout),
      fetchTime(timeout),
    ]);
    if (idOutcome.status === 'rejected') throw asEntryError(idOutcome.reason, 'im_token_rejected');
    if (timeOutcome.status === 'rejected') {
      throw asEntryError(timeOutcome.reason, 'time_sync_network_error');
    }
    const identity = idOutcome.value;
    applyTime(timeOutcome.value);

    const profilePromise = shouldFetchUserProfile(identity)
      ? fetchUserProfile(identity, timeout).catch((err: unknown) => {
          if (identity.mode === 'sim') throw err;
          return null;
        })
      : Promise.resolve(null);

    gate.assertCanStart('im_token');
    const stepTimeout = gate.requestTimeoutMs();

    const tokenTask = (async () => {
      try {
        return await api.fetchImToken(identity, stepTimeout);
      } catch (err) {
        if (isChannelFullError(err)) throw err;
        if (!api.isSignExpired?.(err) || gate.remainingMs() <= 0) throw err;
        gate.assertCanStart('time_sync');
        const nextTime = await fetchTime(gate.requestTimeoutMs());
        applyTime(nextTime);
        gate.assertCanStart('im_token');
        return api.fetchImToken(identity, gate.requestTimeoutMs());
      }
    })();

    const syncTask = (async () => {
      gate.assertCanStart('sync');
      return api.fetchSync(identity, gate.requestTimeoutMs());
    })();

    const [tokenOutcome, syncOutcome] = await Promise.allSettled([tokenTask, syncTask]);
    if (tokenOutcome.status === 'rejected') {
      if (isChannelFullError(tokenOutcome.reason)) {
        showChannelFullDialog(() => closePageAfterChannelFull());
        throw new RoomEntryChannelFull();
      }
      throw asEntryError(tokenOutcome.reason, 'im_token_rejected');
    }
    if (syncOutcome.status === 'rejected') {
      if (isChannelFullError(syncOutcome.reason)) {
        showChannelFullDialog(() => closePageAfterChannelFull());
        throw new RoomEntryChannelFull();
      }
      throw asEntryError(syncOutcome.reason, 'sync_rejected');
    }

    const userId = tokenOutcome.value.userId?.trim() ?? '';
    if (!userId) throw new RoomEntryError('im_token_no_user');
    if (!syncOutcome.value.stage?.trim()) throw new RoomEntryError('sync_bad_response');

    let profile: UserProfile | null = null;
    try {
      profile = await profilePromise;
    } catch (err) {
      throw asEntryError(err, 'im_token_rejected');
    }

    await waitGameAssetPreload(assets);
    return {
      identity: { ...identity, userId },
      userId,
      profile,
    };
  } catch (err) {
    abortGameAssetPreload();
    if (err instanceof RoomEntryError || err instanceof RoomEntryChannelFull) throw err;
    throw asEntryError(err, 'sync_network_error');
  }
}
