/**
 * 结算页钉住。结算画面由各游戏自己画。
 *
 * 第一次应用到结算快照时钉住。钉住期间后续 IM 丢掉，页面停在结算。
 * 用户点了离开之后，迟到的结算消息继续丢，避免又被钉回去。
 * 新一局（非结算且带有 matchId）再清掉「已离开」。
 */

let pinned = false;
let leavePending = false;

export function resetSettlePin(): void {
  pinned = false;
  leavePending = false;
}

export function isSettlePinned(): boolean {
  return pinned;
}

/** 用户点了再来一局、回准备等离开结算的操作。 */
export function leaveSettlePin(): void {
  pinned = false;
  leavePending = true;
}

/**
 * 改画面之前调用。返回 true 就丢掉这条，不要更新阶段。
 * stage 用该游戏快照里的阶段名，结算阶段必须叫 settle。
 */
export function shouldDropWhileSettlePinned(stage: string): boolean {
  if (stage === 'settle' && leavePending) return true;
  return pinned;
}

/** 这条快照已经决定画上画面之后调用。 */
export function noteSettleSnapshotApplied(stage: string, matchId = ''): void {
  if (stage === 'settle') {
    pinned = true;
    return;
  }
  pinned = false;
  if (matchId) leavePending = false;
}
