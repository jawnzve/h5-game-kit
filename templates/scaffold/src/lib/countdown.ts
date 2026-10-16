import { remainingMs } from '@/lib/server-time';

/**
 * 用校时后的结束时刻再算一遍还剩几秒。
 * 画面上是整秒，250ms 刷新一次，跨过秒界最多晚 1/4 秒，不必每秒才对一次钟。
 */
export const COUNTDOWN_TICK_MS = 250;

/** 没有结束时刻 → null；已过 → 0；否则向上取整成秒。 */
export function countdownSecondsFromEndsAt(endsAt: number): number | null {
  if (!endsAt) return null;
  const left = remainingMs(endsAt);
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

/** 阶段提示条：30s */
export function formatStageCountdownLabel(totalSeconds: number): string {
  return `${totalSeconds}s`;
}

/**
 * App 倒计时跳动。结束时刻由游戏从快照里取出。
 * 同一结束时刻先见过剩余 > 0，再落到 0，才 onZero（去等 IM）。结束时刻变了要 noteEndsAtChanged。
 */
export function createCountdownTicker(opts: {
  getEndsAt: () => number;
  setSeconds: (seconds: number | null) => void;
  onZero?: () => void;
}): { start: () => void; stop: () => void; tick: () => void; noteEndsAtChanged: () => void } {
  let timer: ReturnType<typeof setInterval> | null = null;
  let seenPositive = 0;
  let armed = 0;

  function noteEndsAtChanged(): void {
    seenPositive = 0;
    armed = 0;
  }

  function tick(): void {
    const endsAt = opts.getEndsAt();
    if (!endsAt) {
      opts.setSeconds(null);
      return;
    }
    const left = remainingMs(endsAt);
    opts.setSeconds(left > 0 ? Math.ceil(left / 1000) : 0);
    if (left > 0) {
      seenPositive = endsAt;
    } else if (seenPositive === endsAt && armed !== endsAt) {
      armed = endsAt;
      opts.onZero?.();
    }
  }

  function stop(): void {
    if (timer == null) return;
    clearInterval(timer);
    timer = null;
  }

  function start(): void {
    stop();
    tick();
    if (!opts.getEndsAt()) return;
    timer = setInterval(tick, COUNTDOWN_TICK_MS);
  }

  return { start, stop, tick, noteEndsAtChanged };
}
