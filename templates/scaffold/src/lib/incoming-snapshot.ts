/**
 * 采用一条快照只调用 decideIncomingSnapshot。
 * 游戏在 apply 为 true 时吐司、改画面，再 noteSettleSnapshotApplied。
 */
import { KICKED_TOAST } from '@/lib/kick-player';
import { HOST_BECAME_TOAST, shouldToastBecameHost } from '@/lib/room-host';
import { shouldDropWhileSettlePinned } from '@/lib/settle-pin';
import {
  decideVersion,
  ROOM_EXPIRED_REJOIN_TOAST,
  shouldApplyRewoundIm,
  shouldApplyRewoundSync,
  shouldToastKicked,
  shouldToastRoomEpochUnseat,
} from '@/lib/snapshot-version';

export type IncomingSnapshotSource = 'im' | 'sync';

export interface IncomingSnapshotInput {
  source: IncomingSnapshotSource;
  localVersion: number;
  incomingVersion: number;
  prevStage: string;
  incomingStage: string;
  prevSeated: boolean;
  prevIsHost: boolean;
  nextSeated: boolean;
  nextIsHost: boolean;
  nextIncludesSelf: boolean;
  kickUntil?: number;
  nowMs: number;
  lastKickedUntil: number;
  localMatchId?: string;
  incomingMatchId?: string;
  settleLeavePending?: boolean;
}

export interface IncomingSnapshotDecision {
  apply: boolean;
  toasts: string[];
  /** 非空时记下，同一次踢出不重复吐司。 */
  kickedUntil: number | null;
}

export function decideIncomingSnapshot(input: IncomingSnapshotInput): IncomingSnapshotDecision {
  const none: IncomingSnapshotDecision = { apply: false, toasts: [], kickedUntil: null };
  if (shouldDropWhileSettlePinned(input.incomingStage)) return none;

  let apply = decideVersion(input.localVersion, input.incomingVersion) === 'apply';
  if (!apply) {
    apply =
      input.source === 'sync'
        ? shouldApplyRewoundSync({
            localVersion: input.localVersion,
            incomingVersion: input.incomingVersion,
            localMatchId: input.localMatchId ?? '',
            incomingMatchId: input.incomingMatchId ?? '',
          })
        : shouldApplyRewoundIm({
            localVersion: input.localVersion,
            incomingVersion: input.incomingVersion,
            incomingStage: input.incomingStage,
            settleLeavePending: input.settleLeavePending ?? false,
          });
  }
  if (!apply) return none;

  const toasts: string[] = [];
  let kickedUntil: number | null = null;
  if (
    shouldToastKicked({
      prevStage: input.prevStage,
      nextStage: input.incomingStage,
      prevSeated: input.prevSeated,
      nextIncludesSelf: input.nextIncludesSelf,
      kickUntil: input.kickUntil,
      nowMs: input.nowMs,
      lastToastedUntil: input.lastKickedUntil,
    })
  ) {
    toasts.push(KICKED_TOAST);
    kickedUntil = input.kickUntil ?? null;
  }
  if (
    shouldToastRoomEpochUnseat({
      prevStage: input.prevStage,
      prevSeated: input.prevSeated,
      prevVersion: input.localVersion,
      nextVersion: input.incomingVersion,
      nextIncludesSelf: input.nextIncludesSelf,
    })
  ) {
    toasts.push(ROOM_EXPIRED_REJOIN_TOAST);
  }
  if (
    shouldToastBecameHost({
      prevStage: input.prevStage,
      nextStage: input.incomingStage,
      prevSeated: input.prevSeated,
      prevIsHost: input.prevIsHost,
      nextSeated: input.nextSeated,
      nextIsHost: input.nextIsHost,
    })
  ) {
    toasts.push(HOST_BECAME_TOAST);
  }
  return { apply: true, toasts, kickedUntil };
}
