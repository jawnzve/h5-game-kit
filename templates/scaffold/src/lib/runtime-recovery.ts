/** 局内进程级中断恢复（IM / sync）。进房那次失败仍走加载页清单。 */

export type RuntimeRecoveryKind = 'im_reconnect' | 'sync';

export type RuntimeRecoveryPhase = 'loading' | 'failed';

export const RUNTIME_RECOVERY_ERROR_CODES = {
  im_reconnect: 'im_disconnected',
  sync: 'sync_failed',
} as const satisfies Record<RuntimeRecoveryKind, string>;

export type RuntimeRecoveryErrorCode =
  (typeof RUNTIME_RECOVERY_ERROR_CODES)[RuntimeRecoveryKind];

export interface RuntimeRecoveryState {
  kind: RuntimeRecoveryKind;
  phase: RuntimeRecoveryPhase;
}

export interface RuntimeRecoveryCopy {
  loadingMessage: string;
  failTitle: string;
  failMessage: string;
  retryLabel: string;
  errorCode: RuntimeRecoveryErrorCode;
}

const RUNTIME_RECOVERY_FAIL_MESSAGE = '网络不好，请点击下方按钮重试。';
const RUNTIME_RECOVERY_RETRY_LABEL = '重新连接';

export const RUNTIME_RECOVERY_COPY: Record<RuntimeRecoveryKind, RuntimeRecoveryCopy> = {
  im_reconnect: {
    loadingMessage: '网络不好，重连中...',
    failTitle: `error: ${RUNTIME_RECOVERY_ERROR_CODES.im_reconnect}`,
    failMessage: RUNTIME_RECOVERY_FAIL_MESSAGE,
    retryLabel: RUNTIME_RECOVERY_RETRY_LABEL,
    errorCode: RUNTIME_RECOVERY_ERROR_CODES.im_reconnect,
  },
  sync: {
    loadingMessage: '同步数据中...',
    failTitle: `error: ${RUNTIME_RECOVERY_ERROR_CODES.sync}`,
    failMessage: RUNTIME_RECOVERY_FAIL_MESSAGE,
    retryLabel: RUNTIME_RECOVERY_RETRY_LABEL,
    errorCode: RUNTIME_RECOVERY_ERROR_CODES.sync,
  },
};

export function copyForRuntimeRecovery(kind: RuntimeRecoveryKind): RuntimeRecoveryCopy {
  return RUNTIME_RECOVERY_COPY[kind];
}

export function isRuntimeRecoveryLoading(state: RuntimeRecoveryState | null | undefined): boolean {
  return state?.phase === 'loading';
}

export async function runWithInGameRecovery(opts: {
  isInGame: boolean;
  shouldHoldSettle: boolean;
  runSync: (timeoutMs?: number) => Promise<void>;
  setRecovery: (state: RuntimeRecoveryState | null) => void;
  timeoutMs?: number;
}): Promise<void> {
  if (opts.shouldHoldSettle) return;
  if (!opts.isInGame) {
    await opts.runSync(opts.timeoutMs);
    return;
  }
  opts.setRecovery({ kind: 'sync', phase: 'loading' });
  try {
    await opts.runSync(opts.timeoutMs);
    opts.setRecovery(null);
  } catch (err) {
    opts.setRecovery({ kind: 'sync', phase: 'failed' });
    throw err;
  }
}

const IM_RECONNECT_DELAY_MS = 1000;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * IM 非主动断开：转圈，等 1 秒再连 1 次。成功后补一次 sync。仍失败才出警告框。
 * 点「重新连接」走 retry，不再等那 1 秒。
 */
export function createImReconnect(opts: {
  isInGame: () => boolean;
  hasCredentials: () => boolean;
  recoveryKind: () => RuntimeRecoveryKind | null;
  setRecovery: (state: RuntimeRecoveryState | null) => void;
  connect: () => Promise<void>;
  runInGameSync: () => Promise<void>;
}): { onDisconnected: () => Promise<void>; retry: () => Promise<void> } {
  let inflight = false;

  async function connectOnce(pauseMs: number): Promise<void> {
    opts.setRecovery({ kind: 'im_reconnect', phase: 'loading' });
    try {
      if (pauseMs > 0) await wait(pauseMs);
      await opts.connect();
      opts.setRecovery(null);
      void opts.runInGameSync().catch(() => {});
    } catch (err) {
      console.warn('[im] reconnect failed', err);
      opts.setRecovery({ kind: 'im_reconnect', phase: 'failed' });
    }
  }

  async function onDisconnected(): Promise<void> {
    if (!opts.isInGame() || !opts.hasCredentials()) return;
    if (inflight || opts.recoveryKind() === 'im_reconnect') return;
    inflight = true;
    try {
      await connectOnce(IM_RECONNECT_DELAY_MS);
    } finally {
      inflight = false;
    }
  }

  async function retry(): Promise<void> {
    await connectOnce(0);
  }

  return { onDisconnected, retry };
}
