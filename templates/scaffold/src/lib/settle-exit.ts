/**
 * 结算页两个出口。按钮样子各游戏自己画，动作用这里。
 * 再来一局、以及当时没入座的「加入游戏」，都是松开钉住再 join。
 * 回到首页只 sync，不入座。
 */
import { leaveSettlePin } from '@/lib/settle-pin';

export type SettleSeat = 'seated' | 'spectator';

export interface SettleExitButton {
  id: 'home' | 'play-again' | 'join';
  label: string;
  primary: boolean;
  testId: string;
}

export function settleExitButtons(seat: SettleSeat): SettleExitButton[] {
  return [
    { id: 'home', label: '回到首页', primary: false, testId: 'el-btn-home' },
    seat === 'spectator'
      ? { id: 'join', label: '加入游戏', primary: true, testId: 'el-btn-settle-join' }
      : { id: 'play-again', label: '再来一局', primary: true, testId: 'el-btn-play-again' },
  ];
}

export async function requestSettleJoin(join: () => Promise<void> | void): Promise<void> {
  leaveSettlePin();
  await join();
}

export async function requestSettleHome(sync: () => Promise<void> | void): Promise<void> {
  leaveSettlePin();
  await sync();
}
