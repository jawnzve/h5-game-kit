/**
 * 回前台再问一次语音房号。
 * 没变、问失败、还没有旧房号：调用方自己 sync。
 * 变了：走游戏注册的换房回调（断旧 IM、连新频道、只 sync 一次），调用方不要再 sync。
 */

export type ForegroundRoomChanged = (nextRoomId: string) => Promise<void> | void;

let currentRoomId = '';
let onRoomChanged: ForegroundRoomChanged | null = null;
let inflight = false;

/** 进房成功、以及换房成功后，把当前房号记在这里。 */
export function setForegroundRoom(roomId: string): void {
  currentRoomId = roomId.trim();
}

/** 房号变了时由游戏断开旧 IM、连接新频道，并只 sync 一次。 */
export function setForegroundRoomChangedHandler(handler: ForegroundRoomChanged | null): void {
  onRoomChanged = handler;
}

export type ForegroundRoomResult = 'sync' | 'switched';

export async function resumeForegroundRoom(
  readRoomId: () => Promise<string>,
): Promise<ForegroundRoomResult> {
  if (inflight) return 'sync';
  inflight = true;
  try {
    let next = '';
    try {
      next = (await readRoomId()).trim();
    } catch (e) {
      console.warn('[foreground] room query failed', e);
      return 'sync';
    }
    if (!next || !currentRoomId || next === currentRoomId) return 'sync';
    if (!onRoomChanged) {
      console.warn('[foreground] room changed but no handler', { from: currentRoomId, to: next });
      return 'sync';
    }
    await onRoomChanged(next);
    currentRoomId = next;
    return 'switched';
  } finally {
    inflight = false;
  }
}
