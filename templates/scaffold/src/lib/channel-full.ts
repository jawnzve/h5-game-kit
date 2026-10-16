/**
 * 语音房频道已满。点确定后停背景音乐并关页。
 */
import { alertDialog } from '@/lib/ui';
import { stopBgmForLeave } from '@/lib/bgm-bridge';

export const CHANNEL_FULL_ERROR = 'channel_full';
export const CHANNEL_FULL_TITLE = '人数已满';
export const CHANNEL_FULL_MESSAGE = '当前语音房人数已满，请换个语音房进行游戏';

export function isChannelFullError(err: unknown): boolean {
  if (!err || typeof err !== 'object' || !('code' in err)) return false;
  return (err as { code?: string }).code === CHANNEL_FULL_ERROR;
}

export function showChannelFullDialog(onConfirm?: () => void | Promise<void>): void {
  alertDialog(CHANNEL_FULL_TITLE, CHANNEL_FULL_MESSAGE, ['确定'], () => {
    void onConfirm?.();
  });
}

export async function closePageAfterChannelFull(): Promise<boolean> {
  await stopBgmForLeave();
  const bridge = typeof window !== 'undefined' ? window.hybirdapp : undefined;
  if (!bridge?.finish) return false;
  try {
    const res = await bridge.finish();
    return res?.errno === 0 || res?.errno === 200;
  } catch {
    return false;
  }
}
