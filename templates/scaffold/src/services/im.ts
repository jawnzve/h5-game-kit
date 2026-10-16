/**
 * Centrifugo 单频道连接。不认识各游戏的快照字段。
 * 收到一条消息就原样交给 onMessage，由游戏自己判断要不要采用。
 */
import { Centrifuge, type Subscription } from 'centrifuge';

export type ImStatus = 'connecting' | 'connected' | 'disconnected';

let client: Centrifuge | null = null;
let sub: Subscription | null = null;
let onMessage: ((data: unknown) => void) | null = null;
let onStatus: ((status: ImStatus) => void) | null = null;
let onNeedSync: (() => void) | null = null;
let onDisconnected: (() => void) | null = null;
let suppressDisconnectNotify = false;

export function setImHandlers(opts: {
  onMessage: (data: unknown) => void;
  onStatus?: (status: ImStatus) => void;
  onNeedSync?: () => void;
  /** 非主动断开。有这个回调时不再同时调用 onNeedSync。 */
  onDisconnected?: () => void;
}): void {
  onMessage = opts.onMessage;
  onStatus = opts.onStatus ?? null;
  onNeedSync = opts.onNeedSync ?? null;
  onDisconnected = opts.onDisconnected ?? null;
}

/** 订阅超时不抛错，游戏可以先靠 sync 进局。 */
export async function connectIm(opts: {
  wsUrl: string;
  token: string;
  channel: string;
  readyTimeoutMs?: number;
}): Promise<void> {
  await disconnectIm();
  const readyTimeoutMs = opts.readyTimeoutMs ?? 5000;
  onStatus?.('connecting');
  client = new Centrifuge(opts.wsUrl, { token: opts.token });
  client.on('connected', () => {
    onStatus?.('connected');
  });
  client.on('disconnected', () => {
    onStatus?.('disconnected');
    if (suppressDisconnectNotify) return;
    if (onDisconnected) {
      onDisconnected();
      return;
    }
    onNeedSync?.();
  });

  sub = client.newSubscription(opts.channel);
  sub.on('publication', (ctx) => {
    onMessage?.(ctx.data);
  });
  sub.subscribe();
  client.connect();
  try {
    await sub.ready(readyTimeoutMs);
  } catch {
    /* 超时后仍保持重连 */
  }
}

export async function disconnectIm(): Promise<void> {
  suppressDisconnectNotify = true;
  try {
    try {
      sub?.unsubscribe();
    } catch {
      /* ignore */
    }
    sub = null;
    try {
      client?.disconnect();
    } catch {
      /* ignore */
    }
    client = null;
  } finally {
    setTimeout(() => {
      suppressDisconnectNotify = false;
    }, 0);
  }
}
