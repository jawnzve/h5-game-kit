/**
 * GET /health → serverTime。免签。校时只走本服，不用桥 timestamp。
 */
import { BOOT_REQUEST_TIMEOUT_MS } from '@/lib/boot-deadline';

export class HealthError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function apiBase(): string {
  const base = window.httpConfig?.currentEnv?.apiBase;
  if (!base) throw new HealthError('time_sync_network_error', 'http-config 未加载：缺少 apiBase');
  return base.replace(/\/$/, '');
}

function resolveTimeoutMs(timeoutMs?: number): number {
  if (timeoutMs == null) return BOOT_REQUEST_TIMEOUT_MS;
  return Math.max(1, Math.min(BOOT_REQUEST_TIMEOUT_MS, timeoutMs));
}

async function fetchWithTimeout(url: string, timeoutMs?: number): Promise<Response> {
  const ms = resolveTimeoutMs(timeoutMs);
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(ms)
      : undefined;
  try {
    if (signal) return await fetch(url, { method: 'GET', signal });
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { method: 'GET', signal: ctrl.signal });
    } finally {
      window.clearTimeout(timer);
    }
  } catch (err) {
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
    if (name === 'AbortError' || name === 'TimeoutError') {
      throw new HealthError('http_timeout', '请求超时');
    }
    throw new HealthError('network_error', err instanceof Error ? err.message : '网络错误');
  }
}

/** health 在写响应时打戳，加上单向延迟，避免校时落后 RTT */
export async function fetchServerTime(timeoutMs?: number): Promise<number> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const url = `${apiBase()}/health`;
  const res = await fetchWithTimeout(url, timeoutMs);
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* empty */
  }
  if (!res.ok) {
    throw new HealthError('http_error', String(data.message ?? res.statusText), res.status);
  }
  const serverTime = Number(data.serverTime);
  if (!Number.isFinite(serverTime) || serverTime <= 0) {
    throw new HealthError('time_sync_bad_response', 'health 响应缺少 serverTime', res.status);
  }
  const rtt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return serverTime + rtt / 2;
}
