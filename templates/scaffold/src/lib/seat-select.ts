/**
 * 准备阶段点空位。还没坐下发 join，已经坐下发 change-seat。
 * 座位怎么画、请求怎么发，由各游戏自己做。
 */
export type SeatSelectAction =
  | { action: 'join'; seat: number }
  | { action: 'change-seat'; seat: number };

export function seatSelectAction(alreadySeated: boolean, seat: number): SeatSelectAction {
  if (alreadySeated) return { action: 'change-seat', seat };
  return { action: 'join', seat };
}

export interface SeatPlayer {
  seat?: number;
}

/** 没有座位号时退回列表顺序，从 1 开始。 */
export function playerSeatNo(player: SeatPlayer, index: number): number {
  return player.seat && player.seat > 0 ? player.seat : index + 1;
}

/**
 * 固定格数。有座位号的放进对应格，空位留空。
 * 座位号越界或重复的人补进剩余空格。
 */
export function buildSeatSlots<T extends SeatPlayer>(players: T[], cap: number): (T | null)[] {
  const slots: (T | null)[] = Array.from({ length: cap }, () => null);
  const overflow: T[] = [];
  players.forEach((player, index) => {
    const seat = playerSeatNo(player, index);
    if (seat >= 1 && seat <= cap && !slots[seat - 1]) slots[seat - 1] = player;
    else overflow.push(player);
  });
  for (const player of overflow) {
    const free = slots.indexOf(null);
    if (free < 0) break;
    slots[free] = player;
  }
  return slots;
}
