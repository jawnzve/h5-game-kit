function performanceNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

/** 用单调时钟推算当前服务器时间，避免 ServerTimeSync.now() 每秒才刷新一次 */
function serverNowLive(): number {
  const sync = window.ServerTimeSync;
  if (sync?.isInitialized?.()) {
    const debug = sync.getDebugInfo?.();
    if (
      debug &&
      typeof debug.baseServerTimestamp === 'number' &&
      debug.baseServerTimestamp > 0 &&
      typeof debug.basePerfNow === 'number'
    ) {
      return debug.baseServerTimestamp + (performanceNow() - debug.basePerfNow);
    }
    const now = sync.now?.();
    if (typeof now === 'number' && Number.isFinite(now)) return now;
  }
  return Date.now();
}

/** 当前服务器时间（未初始化时回退 Date.now） */
export function serverNow(): number {
  return serverNowLive();
}

export function isServerTimeReady(): boolean {
  return Boolean(window.ServerTimeSync?.isInitialized?.());
}

/** 倒计时剩余：IM 结束时间 − 校时后的当前服务器时间 */
export function remainingMs(endTimestamp: number): number {
  return Math.max(0, endTimestamp - serverNowLive());
}

/** MM:SS */
export function formatCountdown(ms: number): string {
  if (window.ServerTimeSync?.formatTime) {
    return window.ServerTimeSync.formatTime(ms);
  }
  if (ms <= 0) return '00:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/** 仅进房、回前台、sign_expired 重试调用。IM / sync / 操作回包不校时。 */
export function applyServerTime(serverTime: number): void {
  if (window.ServerTimeSync?.isInitialized?.()) {
    window.ServerTimeSync.calibrate?.(serverTime);
    return;
  }
  window.ServerTimeSync?.initialize?.(serverTime);
}
