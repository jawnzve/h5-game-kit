/** 按钮节流。请求还没结束、或 200 毫秒内再点，吐司且不再发请求。 */
import { toast } from '@/lib/ui';

export const THROTTLE_TOAST_MESSAGE = '操作太快了，慢一点';
export const THROTTLE_DEFAULT_MS = 200;

export function notifyThrottled(): void {
  toast(THROTTLE_TOAST_MESSAGE);
}

export function throttleApiCall(key: string, intervalMs = THROTTLE_DEFAULT_MS): boolean {
  const ok = window.ThrottleUtil?.throttleApiCall
    ? window.ThrottleUtil.throttleApiCall(key, intervalMs)
    : true;
  if (!ok) notifyThrottled();
  return ok;
}
