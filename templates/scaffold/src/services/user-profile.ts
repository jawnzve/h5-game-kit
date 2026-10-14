import { isE2E } from '@/lib/e2e';

export interface UserProfile {
  userId: string;
  nickname: string;
  avatar: string;
  gender: number;
}

/** ③-F 的身份对象只要带上这三项即可调用。 */
export interface ProfileCaller {
  mode: 'sim' | 'bridge';
  token?: string;
  userId?: string;
}

export class ProfileError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const PROFILE_TIMEOUT_MS = 8000;
const AUTHORIZE_TOKEN_HEADER = 'authorize-token';

function userApiBase(): string {
  return (window.httpConfig?.currentEnv?.userApiBase ?? '').replace(/\/$/, '');
}

function profileSignKey(): string {
  return window.httpConfig?.currentEnv?.signKey ?? '';
}

/** 真机桥 token，或 small-test 浏览器按用户 ID 查资料。本机 sim / e2e 不调。 */
export function shouldFetchUserProfile(caller: ProfileCaller): boolean {
  if (isE2E()) return false;
  const env = window.httpConfig?.currentEnv;
  if (!env || env.name === 'LOCAL') return false;
  if (!userApiBase()) return false;
  if (!profileSignKey()) return false;
  if (caller.mode === 'bridge') return Boolean(caller.token?.trim());
  return env.name === 'SMALL-TEST' && caller.mode === 'sim' && Boolean(caller.userId?.trim());
}

/** 小测资料网关认 authorize-token 里的用户 ID，不校验签名段。仅 small-test 浏览器使用。 */
function smallTestProfileToken(userId: string): string {
  const raw = `${userId},${Math.floor(Date.now() / 1000)},browser`;
  return btoa(unescape(encodeURIComponent(raw)));
}

function isErrnoOk(errno: unknown): boolean {
  return errno === 0 || errno === '0';
}

function normalizeGender(value: unknown): number {
  const n = Number(value);
  if (n === 1 || n === 2) return n;
  return 0;
}

/**
 * GET {userApiBase}/api/user/profile
 * 空业务参签名：`|{unixSeconds}|{signKey}`。
 */
export async function fetchUserProfile(
  caller: ProfileCaller,
  timeoutMs = PROFILE_TIMEOUT_MS,
): Promise<UserProfile> {
  const token =
    caller.token?.trim() ||
    (caller.mode === 'sim' && caller.userId?.trim() ? smallTestProfileToken(caller.userId.trim()) : '');
  if (!token) {
    throw new ProfileError('missing_identity', '缺少 authorize-token', 0);
  }
  if (typeof md5 !== 'function') {
    throw new Error('md5 未加载（检查 app-index.html 是否引入 MD5.js）');
  }

  const time = Math.floor(Date.now() / 1000);
  const sign = md5(`|${time}|${profileSignKey()}`);
  const qs = new URLSearchParams({ _sign: sign, _time: String(time) });
  const url = `${userApiBase()}/api/user/profile?${qs.toString()}`;

  const ms = Math.max(1, Math.min(PROFILE_TIMEOUT_MS, timeoutMs));
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), ms);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: {
        [AUTHORIZE_TOKEN_HEADER]: token,
        'cli-os': 'web',
        'app-version': '1.0.0',
        Accept: 'application/json',
      },
      signal: ctrl.signal,
    });
  } catch (err) {
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
    if (name === 'AbortError' || name === 'TimeoutError') {
      throw new ProfileError('http_timeout', '请求超时', 0);
    }
    throw new ProfileError('network_error', err instanceof Error ? err.message : '网络错误', 0);
  } finally {
    window.clearTimeout(timer);
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* empty */
  }
  if (!res.ok || !isErrnoOk(data.errno)) {
    throw new ProfileError(
      String(data.errno ?? 'http_error'),
      String(data.error || data.message || res.statusText || '资料请求失败'),
      res.status,
    );
  }

  const raw = (data.data && typeof data.data === 'object' ? data.data : {}) as Record<string, unknown>;
  return {
    userId: String(raw.userId ?? '').trim(),
    nickname: String(raw.nickname ?? '').trim(),
    avatar: String(raw.avatar ?? '').trim(),
    gender: normalizeGender(raw.gender),
  };
}
