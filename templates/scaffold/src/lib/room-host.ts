import { toast } from '@/lib/ui';

export const HOST_BECAME_TOAST = '你已成为房主';

/**
 * 准备阶段里，本来就坐着、不是房主，这一帧变成房主，才提示。
 * 空厅第一个坐下成为房主，不提示。
 */
export function shouldToastBecameHost(opts: {
  prevStage: string;
  nextStage: string;
  prevSeated: boolean;
  prevIsHost: boolean;
  nextSeated: boolean;
  nextIsHost: boolean;
}): boolean {
  if (opts.prevStage !== 'ready' || opts.nextStage !== 'ready') return false;
  if (!opts.prevSeated || !opts.nextSeated) return false;
  return !opts.prevIsHost && opts.nextIsHost;
}

export function toastBecameHostIfNeeded(opts: Parameters<typeof shouldToastBecameHost>[0]): boolean {
  if (!shouldToastBecameHost(opts)) return false;
  toast(HOST_BECAME_TOAST);
  return true;
}
