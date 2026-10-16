import { reactive } from 'vue';
import { ASSET_PRELOAD_MANIFEST } from '@/generated/asset-preload-manifest';
import { PRELOAD_ASSET_URLS, preloadAssetKind } from '@/lib/asset-preload-catalog';
import { isE2E } from '@/lib/e2e';

const BYTES_PER_M = 1024 * 1024;
const PRELOAD_CONCURRENCY = 4;
/** 进房检查通过后，再等预加载的最长时间。到点仍进游戏。 */
const ASSET_WAIT_MS = 5_000;
const DECODE_TIMEOUT_MS = 2_500;

export type GameAssetPreloadProgress = {
  loadedBytes: number;
  totalBytes: number;
  done: boolean;
};

export const gameAssetPreloadProgress = reactive<GameAssetPreloadProgress>({
  loadedBytes: 0,
  totalBytes: ASSET_PRELOAD_MANIFEST.totalBytes,
  done: false,
});

/** 展示用：23.38M */
export function formatAssetMegabytes(bytes: number): string {
  const n = Math.max(0, bytes) / BYTES_PER_M;
  return `${n.toFixed(2)}M`;
}

const sizeByUrl = new Map<string, number>(
  ASSET_PRELOAD_MANIFEST.files.map((f) => [f.url, f.bytes]),
);

let inflight: Promise<void> | null = null;
let abortCtl: AbortController | null = null;

function markComplete(): void {
  gameAssetPreloadProgress.loadedBytes = gameAssetPreloadProgress.totalBytes;
  gameAssetPreloadProgress.done = true;
}

function publish(completedBytes: number, inflightBytes: Map<string, number>): void {
  let n = completedBytes;
  for (const v of inflightBytes.values()) n += v;
  const cap = gameAssetPreloadProgress.totalBytes;
  gameAssetPreloadProgress.loadedBytes = cap > 0 ? Math.min(cap, n) : n;
}

async function runPool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  const n = Math.max(1, Math.min(limit, queue.length || 1));
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (queue.length) {
        const item = queue.shift();
        if (item === undefined) return;
        await fn(item);
      }
    }),
  );
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | void> {
  return new Promise((resolve) => {
    const t = window.setTimeout(() => resolve(), ms);
    void p.then(
      (v) => {
        window.clearTimeout(t);
        resolve(v);
      },
      () => {
        window.clearTimeout(t);
        resolve();
      },
    );
  });
}

async function readBody(
  res: Response,
  url: string,
  inflightBytes: Map<string, number>,
  completedBytes: { n: number },
  signal: AbortSignal,
): Promise<ArrayBuffer | null> {
  const reader = res.body?.getReader();
  if (!reader) {
    const buf = await res.arrayBuffer();
    inflightBytes.set(url, buf.byteLength);
    publish(completedBytes.n, inflightBytes);
    return buf;
  }
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (true) {
    if (signal.aborted) return null;
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      inflightBytes.set(url, received);
      publish(completedBytes.n, inflightBytes);
    }
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out.buffer;
}

function warmImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve();
      return;
    }
    const img = new Image();
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    img.onload = done;
    img.onerror = done;
    img.src = url;
    if (typeof img.decode === 'function') {
      void img.decode().then(done, done);
    }
  });
}

function warmAudio(url: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof Audio === 'undefined') {
      resolve();
      return;
    }
    const el = new Audio();
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      el.removeAttribute('src');
      el.load();
      resolve();
    };
    el.preload = 'auto';
    el.addEventListener('canplaythrough', done, { once: true });
    el.addEventListener('error', done, { once: true });
    el.src = url;
    el.load();
    window.setTimeout(done, DECODE_TIMEOUT_MS);
  });
}

async function preloadAll(signal: AbortSignal): Promise<void> {
  const completed = { n: 0 };
  const inflightBytes = new Map<string, number>();
  gameAssetPreloadProgress.totalBytes = ASSET_PRELOAD_MANIFEST.totalBytes;
  gameAssetPreloadProgress.loadedBytes = 0;
  gameAssetPreloadProgress.done = false;

  await runPool([...PRELOAD_ASSET_URLS], PRELOAD_CONCURRENCY, async (url) => {
    if (signal.aborted) return;
    const hint = sizeByUrl.get(url) ?? 0;
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(String(res.status));
      await readBody(res, url, inflightBytes, completed, signal);
      inflightBytes.delete(url);
      completed.n += hint;
      publish(completed.n, inflightBytes);
      if (preloadAssetKind(url) === 'image') {
        await withTimeout(warmImage(url), DECODE_TIMEOUT_MS);
      } else {
        await withTimeout(warmAudio(url), DECODE_TIMEOUT_MS);
      }
    } catch {
      inflightBytes.delete(url);
      completed.n += hint;
      publish(completed.n, inflightBytes);
    }
  });

  if (!signal.aborted) markComplete();
}

/** 开始预加载（可重复调用，共用同一 Promise） */
export function startGameAssetPreload(): Promise<void> {
  if (gameAssetPreloadProgress.done && inflight) return inflight;
  if (inflight) return inflight;
  if (typeof window === 'undefined' || isE2E()) {
    markComplete();
    inflight = Promise.resolve();
    return inflight;
  }
  abortCtl = new AbortController();
  inflight = preloadAll(abortCtl.signal).finally(() => {
    if (!gameAssetPreloadProgress.done && !abortCtl?.signal.aborted) {
      markComplete();
    }
  });
  return inflight;
}

/** 等预加载结束。进房检查通过后最多再等 5 秒，到点仍进房。 */
export async function waitGameAssetPreload(
  started?: Promise<void>,
  timeoutMs: number = ASSET_WAIT_MS,
): Promise<void> {
  const p = started ?? startGameAssetPreload();
  await Promise.race([
    p,
    new Promise<void>((resolve) => {
      window.setTimeout(() => resolve(), timeoutMs);
    }),
  ]);
  markComplete();
}

/** 进房失败时停掉剩余下载 */
export function abortGameAssetPreload(): void {
  abortCtl?.abort();
  abortCtl = null;
  inflight = null;
}
