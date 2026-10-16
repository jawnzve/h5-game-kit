/** HTTP 成功或倒计时归零后，等待 IM 的时长；超时则转圈 sync。不要用 startDelayedSyncDetection。 */
export const IM_WAIT_SYNC_MS = 2000;

export function createImWaitSync(opts: {
  shouldSkip: () => boolean;
  runInGameSync: () => Promise<void>;
}): { start: () => void; stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;

  function stop(): void {
    if (timer == null) return;
    clearTimeout(timer);
    timer = null;
  }

  function start(): void {
    if (opts.shouldSkip()) return;
    stop();
    timer = setTimeout(() => {
      timer = null;
      if (opts.shouldSkip()) return;
      void opts.runInGameSync().catch(() => {});
    }, IM_WAIT_SYNC_MS);
  }

  return { start, stop };
}
