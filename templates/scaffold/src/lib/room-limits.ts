import { toast } from '@/lib/ui';

export interface RoomCapacity {
  minPlayers: number;
  maxPlayers: number;
}

export function roomFullMessage(): string {
  return '人数已满';
}

export function tooFewPlayersMessage(minPlayers: number): string {
  return `人数不足，至少 ${minPlayers} 人才能开始游戏`;
}

/** 已满则吐司并返回 true，调用方不要再发 join。 */
export function toastIfRoomFull(seatedCount: number, capacity: RoomCapacity): boolean {
  if (seatedCount < capacity.maxPlayers) return false;
  toast(roomFullMessage(), 'error');
  return true;
}

/** 少于最少人数则吐司并返回 true，调用方不要发 start。 */
export function toastIfTooFewPlayers(seatedCount: number, capacity: RoomCapacity): boolean {
  if (seatedCount >= capacity.minPlayers) return false;
  toast(tooFewPlayersMessage(capacity.minPlayers), 'error');
  return true;
}
