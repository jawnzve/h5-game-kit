/** 快照版本。比本地新就采用；更旧的先丢掉，再看是不是房间重建后从头计。 */

export type VersionDecision = 'apply' | 'drop';

export function decideVersion(local: number, incoming: number): VersionDecision {
  if (incoming <= local) return 'drop';
  return 'apply';
}

export const ROOM_EXPIRED_REJOIN_TOAST = '房间已刷新，请重新加入';

/**
 * 准备阶段自己从座位上消失，而且新版本比本地小：房间过期后重建，version 从头计。
 */
export function shouldToastRoomEpochUnseat(opts: {
  prevStage: string;
  prevSeated: boolean;
  prevVersion: number;
  nextVersion: number;
  nextIncludesSelf: boolean;
}): boolean {
  if (opts.prevStage !== 'ready') return false;
  if (!opts.prevSeated || opts.nextIncludesSelf) return false;
  return opts.nextVersion < opts.prevVersion;
}

/**
 * 准备阶段自己从座位消失，快照里还有没过期的踢出记录。同一个解禁时刻只提示一次。
 */
export function shouldToastKicked(opts: {
  prevStage: string;
  nextStage: string;
  prevSeated: boolean;
  nextIncludesSelf: boolean;
  kickUntil: number | undefined;
  nowMs: number;
  lastToastedUntil: number;
}): boolean {
  if (opts.prevStage !== 'ready' || opts.nextStage !== 'ready') return false;
  if (!opts.prevSeated || opts.nextIncludesSelf) return false;
  const until = opts.kickUntil;
  if (typeof until !== 'number' || !Number.isFinite(until)) return false;
  return until > opts.nowMs && until !== opts.lastToastedUntil;
}

/**
 * sync 带回来的版本更小：不是同一局的迟到包时，采用新快照。
 * matchId 字段名按该游戏契约。
 */
export function shouldApplyRewoundSync(opts: {
  localVersion: number;
  incomingVersion: number;
  localMatchId: string;
  incomingMatchId: string;
}): boolean {
  if (opts.incomingVersion >= opts.localVersion) return false;
  if (opts.incomingMatchId && opts.incomingMatchId === opts.localMatchId) return false;
  return true;
}

/**
 * 更旧的 IM：已离开结算页的迟到非 settle 包，或准备厅回绕，直接采用。
 * 同一局迟到的局中旧包仍丢掉。
 */
export function shouldApplyRewoundIm(opts: {
  localVersion: number;
  incomingVersion: number;
  incomingStage: string;
  settleLeavePending: boolean;
}): boolean {
  if (opts.incomingVersion >= opts.localVersion) return false;
  if (opts.incomingStage === 'settle') return false;
  if (opts.settleLeavePending) return true;
  return opts.incomingStage === 'ready';
}
